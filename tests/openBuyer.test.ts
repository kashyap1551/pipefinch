import { describe, expect, it } from "vitest";
import { exportCsv } from "@/lib/csv/export";
import { formToIcp, type ProfileForm } from "@/lib/icp/form";
import { checkProposal, NOT_ENOUGH } from "@/lib/icp/proposal";
import { icpSchema, type Buyer, type Icp } from "@/lib/icp/types";
import type { Lead } from "@/lib/leads/types";
import { buildPdlSearchQuery } from "@/lib/providers/pdl";
import { fitFor, reasonsFor, type Reason } from "@/lib/ranking/rank";
import { exampleIcp, exampleLead } from "./helpers";

// A buyer without a role: "the owner, whatever the record calls their department". Allowed only when its levels include owner or cxo.

const open = (...levels: Buyer["levels"]): Buyer => ({ role: null, levels });

describe("a buyer without a role, in a profile", () => {
  it.each<[string, Buyer["levels"]]>([
    ["owner", ["owner"]],
    ["cxo", ["cxo"]],
    ["owner and manager", ["owner", "manager"]],
    ["director and cxo", ["director", "cxo"]],
  ])("is allowed with %s", (_, levels) => {
    expect(icpSchema.safeParse(exampleIcp({ buyers: [open(...levels)] })).success).toBe(true);
  });

  it.each<[string, Buyer["levels"]]>([
    ["no level", []],
    ["only manager", ["manager"]],
    ["director and vp", ["director", "vp"]],
  ])("is refused with %s", (_, levels) => {
    expect(icpSchema.safeParse(exampleIcp({ buyers: [{ role: null, levels }] })).success).toBe(false);
  });

  const form = (buyers: Buyer[]): ProfileForm => ({ industries: ["automotive"], anyIndustry: false, sizeBands: ["51-200"], hqCountries: ["germany"], buyers, excludedIndustries: [] });

  it("is named as unfinished by the form instead of breaking it", () => {
    expect(formToIcp(form([{ role: null, levels: ["manager"] }]))).toEqual({ ok: false, missing: ["openBuyerLevels"] });
    expect(formToIcp(form([open("owner")])).ok).toBe(true);
  });
});

/** Operations directors, and owners of any department. */
const icp: Icp = exampleIcp({ buyers: [{ role: "operations", levels: ["director"] }, open("owner")] });

const person = (change: Partial<Lead["person"]>) => exampleLead({ person: { ...exampleLead().person, jobTitle: "Invented", role: null, levels: [], ...change } });
const of = (reasons: Reason[], criterion: string) => reasons.find((r) => r.criterion === criterion)!;
const judged = (lead: Lead, profile: Icp = icp) => {
  const reasons = reasonsFor(lead, profile);
  return { role: of(reasons, "role"), level: of(reasons, "level"), fit: fitFor(reasons) };
};

describe("ranking with a buyer without a role", () => {
  it("accepts an owner who states no role: the level carries the role point", () => {
    const { role, level, fit } = judged(person({ levels: ["owner"] }));
    expect(role).toEqual({ criterion: "role", outcome: "met", fieldPath: "person.levels", value: ["owner"], anyRole: true });
    expect(level.outcome).toBe("met");
    expect(fit).toBe("high");
  });

  it("accepts an owner of another department", () => {
    const { role, fit } = judged(person({ role: "marketing", levels: ["owner"] }));
    expect(role).toMatchObject({ outcome: "met", anyRole: true });
    expect(fit).toBe("high");
  });

  it("accepts an owner read from the job title, and says both", () => {
    const { role, fit } = judged(person({ jobTitle: "Inhaberin" }));
    expect(role).toEqual({ criterion: "role", outcome: "met", fieldPath: "person.jobTitle", value: "Inhaberin", inferred: true, anyRole: true });
    expect(fit).toBe("high");
  });

  it("keeps a named role as it was: the record's role is the reason", () => {
    const { role, level, fit } = judged(person({ role: "operations", levels: ["director"] }));
    expect(role).toEqual({ criterion: "role", outcome: "met", fieldPath: "person.role", value: "operations" });
    expect(level.outcome).toBe("met");
    expect(fit).toBe("high");
  });

  it("asks a named role also for the levels of the buyer without a role", () => {
    expect(judged(person({ role: "operations", levels: ["owner"] })).fit).toBe("high");
    expect(judged(person({ role: "operations", levels: ["manager"] })).fit).toBe("low");
  });

  it("does not accept another department at a level nobody asked for", () => {
    const { role, level, fit } = judged(person({ role: "marketing", levels: ["manager"] }));
    expect(role.outcome).toBe("not met");
    expect(role.anyRole).toBeUndefined();
    expect(level.outcome).toBe("not met");
    expect(fit).toBe("low");
  });

  it("leaves a person with neither role nor level without evidence", () => {
    const { role, level, fit } = judged(person({}));
    expect(role.outcome).toBe("no evidence");
    expect(level.outcome).toBe("no evidence");
    expect(fit).toBe("low");
  });

  describe("when it is the only buyer", () => {
    const owners = exampleIcp({ buyers: [open("owner")] });

    it("an unknown level is no evidence on the role point, not a miss", () => {
      expect(judged(person({ role: "marketing" }), owners).role.outcome).toBe("no evidence");
    });

    it("a known other level is not met", () => {
      expect(judged(person({ role: "marketing", levels: ["manager"] }), owners).role.outcome).toBe("not met");
      expect(judged(person({ levels: ["manager"] }), owners).role.outcome).toBe("not met");
    });
  });

  it("writes into the export that any role was accepted", () => {
    const lead = person({ levels: ["owner"] });
    const reasons = reasonsFor(lead, icp);
    expect(exportCsv([{ lead, reasons }], "hubspot")).toContain("person.levels: met (owner, any role accepted at this level)");
  });
});

describe("a search with a buyer without a role", () => {
  it("asks for the level alone, with no role clause", () => {
    const must = buildPdlSearchQuery(icp).bool.must;
    expect(must.at(-1)).toEqual({
      bool: {
        should: [{ bool: { must: [{ term: { job_title_role: "operations" } }, { terms: { job_title_levels: ["director"] } }] } }, { bool: { must: [{ terms: { job_title_levels: ["owner"] } }] } }],
      },
    });
  });
});

describe("a proposed buyer without a role", () => {
  const description = "We sell tills to the owners of small bakeries in Germany.";
  const answer = (values: unknown[]) => ({ buyers: { values, evidence: "owners of small bakeries" } });

  it("is kept with the level owner", () => {
    expect(checkProposal(answer([{ role: null, levels: ["owner"] }]), description).proposal.buyers.values).toEqual([{ role: null, levels: ["owner"] }]);
  });

  it("is dropped without owner or cxo, and named in the notes", () => {
    const { proposal } = checkProposal(answer([{ role: null, levels: ["manager"] }]), description);
    expect(proposal.buyers).toEqual({ values: [], evidence: NOT_ENOUGH });
    expect(proposal.notes).toContain("buyer without a role (levels: manager)");
  });

  it("is joined when named twice, then judged on all its levels", () => {
    const values = [{ role: null, levels: ["manager"] }, { role: null, levels: ["owner"] }];
    expect(checkProposal(answer(values), description).proposal.buyers.values).toEqual([{ role: null, levels: ["manager", "owner"] }]);
  });

  it("is not made out of a role that is missing or unknown", () => {
    expect(checkProposal(answer([{ levels: ["owner"] }, { role: "boss", levels: ["owner"] }]), description).proposal.buyers.values).toEqual([]);
  });
});
