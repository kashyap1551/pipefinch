import { APICallError, RetryError } from "ai";
import { MockLanguageModelV4 } from "ai/test";
import { describe, expect, it, vi } from "vitest";
import { MissingSettingError } from "@/lib/ai/model";
import { PROFILE_MESSAGES, PROFILE_NOTES } from "@/lib/icp/messages";
import { checkProposal, NO_VALUE, NOT_ENOUGH } from "@/lib/icp/proposal";
import { proposeIcp, serverProposeDeps, toProfileError, type ProposeDeps } from "@/lib/icp/propose";
import { fixture } from "./helpers";

type Saved = { content: { type: "text"; text: string }[] };

const saved = (name: string) => fixture(`groq/${name}.json`) as Saved;
const savedAnswer = (name: string) => JSON.parse(saved(name).content[0].text);
const answering = (name: string) => new MockLanguageModelV4({ doGenerate: async () => saved(name) as never });

function deps(model: MockLanguageModelV4 | (() => never), aiEnabled = true): ProposeDeps {
  return {
    switches: { dataEnabled: false, aiEnabled, ownKeysEnabled: false },
    model: typeof model === "function" ? model : () => model,
    instructions: () => "invented instructions",
    ownerAccess: true,
    takeCall: async () => true,
  };
}

const T2 = "Lagerlicht has 60 people and retrofits warehouses with motion-sensing LED lighting that cuts energy bills. Our customers are logistics firms and manufacturers with large halls in Germany, Austria and Switzerland.";
const T4 = "Nordlohn employs 1,200 people and runs payroll and HR administration for mid-sized companies of any industry. We sell to HR directors and finance heads in Germany, Sweden, Norway, Denmark and Finland, but never to staffing agencies or other HR firms.";

const nothing = { values: [], evidence: NOT_ENOUGH };
const raw = (change: object = {}) => ({
  industries: nothing,
  industries_note: NO_VALUE,
  sizeBands: nothing,
  hqCountries: nothing,
  buyers: nothing,
  exclusions: nothing,
  notes: "",
  ...change,
});

describe("proposeIcp with AI switched off", () => {
  it("says so and never touches a model", async () => {
    const model = vi.fn(() => {
      throw new Error("the model must not be built");
    });
    await expect(proposeIcp(T2, deps(model as never, false))).resolves.toEqual({ ok: false, error: { kind: "ai_off", message: PROFILE_MESSAGES.ai_off } });
    expect(model).not.toHaveBeenCalled();
  });

  it("is off by default", async () => {
    const result = await proposeIcp(T2);
    expect(result.ok ? "ok" : result.error.kind).toBe("ai_off");
  });

  it("is off for any value but exactly true", async () => {
    vi.stubEnv("AI_ENABLED", "TRUE");
    vi.stubEnv("GROQ_API_KEY", "invented-not-a-key");
    const result = await proposeIcp(T2); // the network guard fails this test if anything is sent
    expect(result.ok ? "ok" : result.error.kind).toBe("ai_off");
  });
});

describe("proposeIcp: our key", () => {
  it("is not used without the owner's access, whatever else is right", async () => {
    const model = answering("T2");
    const takeCall = vi.fn(async () => true);
    const result = await proposeIcp(T2, { ...deps(model), ownerAccess: false, takeCall });
    expect(result).toEqual({ ok: false, error: { kind: "access", message: PROFILE_MESSAGES.access } });
    expect(takeCall).not.toHaveBeenCalled();
    expect(model.doGenerateCalls).toHaveLength(0);
  });

  it("is not used once today's calls are gone", async () => {
    const model = answering("T2");
    const result = await proposeIcp(T2, { ...deps(model), takeCall: async () => false });
    expect(result).toEqual({ ok: false, error: { kind: "daily_cap", message: PROFILE_MESSAGES.daily_cap } });
    expect(model.doGenerateCalls).toHaveLength(0);
  });

  it("takes one call before it asks", async () => {
    const events: string[] = [];
    const model = new MockLanguageModelV4({
      doGenerate: async () => {
        events.push("asked");
        return saved("T2") as never;
      },
    });
    await proposeIcp(T2, { ...deps(model), takeCall: async () => events.push("taken") > 0 });
    expect(events).toEqual(["taken", "asked"]);
  });

  it("spends nothing on a bad description or a server that is not set up", async () => {
    const takeCall = vi.fn(async () => true);
    await proposeIcp("too short", { ...deps(answering("T2")), takeCall });
    const unset = deps((() => {
      throw new MissingSettingError("GROQ_API_KEY");
    }) as never);
    expect(await proposeIcp(T2, { ...unset, takeCall })).toMatchObject({ error: { kind: "not_set_up" } });
    expect(takeCall).not.toHaveBeenCalled();
  });

  it("is closed unless the caller opens it", () => {
    expect(serverProposeDeps({ AI_ENABLED: "true" }).ownerAccess).toBe(false);
  });
});

describe("proposeIcp: the description", () => {
  it.each([
    ["19 characters", "a".repeat(19)],
    ["19 characters and spaces around them", `   ${"a".repeat(19)}   `],
    ["2,001 characters", "a".repeat(2001)],
  ])("refuses %s without asking the model", async (_, description) => {
    const model = answering("T2");
    const result = await proposeIcp(description, deps(model));
    expect(result).toEqual({ ok: false, error: { kind: "bad_request", message: PROFILE_MESSAGES.bad_request } });
    expect(model.doGenerateCalls).toHaveLength(0);
  });

  it.each([20, 2000])("takes %i characters", async (length) => {
    const model = answering("T2");
    expect((await proposeIcp("a".repeat(length), deps(model))).ok).toBe(true);
    expect(model.doGenerateCalls).toHaveLength(1);
  });
});

describe("proposeIcp with a saved answer", () => {
  it("returns the checked proposal", async () => {
    const result = await proposeIcp(T2, deps(answering("T2")));
    expect(result).toEqual({
      ok: true,
      unsupported: [],
      proposal: {
        industries: { values: ["logistics and supply chain", "warehousing", "machinery"], evidence: "logistics firms and manufacturers with large halls" },
        sizeBands: { values: ["201-500", "501-1000", "1001-5000"], evidence: "with large halls" },
        hqCountries: { values: ["germany", "austria", "switzerland"], evidence: "Germany, Austria and Switzerland" },
        buyers: { values: [{ role: "operations", levels: ["director", "manager"] }], evidence: "cuts energy bills" },
        exclusions: nothing,
        notes: "",
      },
    });
  });

  it("keeps 'any industry' with its quote, and the exclusions", async () => {
    const result = await proposeIcp(T4, deps(answering("T4")));
    if (!result.ok) throw new Error(result.error.kind);
    expect(result.proposal.industriesNote).toBe("any industry");
    expect(result.proposal.industries).toEqual({ values: [], evidence: "mid-sized companies of any industry" });
    expect(result.proposal.exclusions.values).toEqual(["staffing and recruiting", "human resources", "outsourcing/offshoring"]);
    expect(result.unsupported).toEqual([]);
  });

  it("refuses a whole answer with a value that is not allowed", async () => {
    const result = await proposeIcp(T2, deps(answering("bad-answer")));
    expect(result).toEqual({ ok: false, error: { kind: "bad_response", message: PROFILE_MESSAGES.bad_response } });
  });

  it("empties a field whose quote is not in the description, and keeps the rest", async () => {
    const result = await proposeIcp(T2, deps(answering("bad-quote")));
    if (!result.ok) throw new Error(result.error.kind);
    expect(result.proposal.industries).toEqual(nothing);
    expect(result.proposal.hqCountries.values).toEqual(["germany", "austria", "switzerland"]);
    expect(result.unsupported).toEqual(["industries"]);
  });

  it("refuses an answer that is not JSON", async () => {
    const model = new MockLanguageModelV4({ doGenerate: async () => ({ ...(saved("T2") as object), content: [{ type: "text", text: "I think logistics." }] }) as never });
    const result = await proposeIcp(T2, deps(model));
    expect(result.ok ? "ok" : result.error.kind).toBe("bad_response");
  });

  it("refuses an answer that was cut off", async () => {
    const model = new MockLanguageModelV4({ doGenerate: async () => ({ ...(saved("T2") as object), content: [], finishReason: { unified: "length", raw: "length" } }) as never });
    const result = await proposeIcp(T2, deps(model));
    expect(result.ok ? "ok" : result.error.kind).toBe("bad_response");
  });
});

describe("the checks after the model", () => {
  const countries = (evidence: string, description = T2) => checkProposal(raw({ hqCountries: { values: ["germany"], evidence } }), description);

  it("keeps a quote that differs only in capitals and white space", () => {
    expect(countries("GERMANY,   Austria\nand switzerland").proposal.hqCountries).toEqual({ values: ["germany"], evidence: "GERMANY,   Austria\nand switzerland" });
    expect(countries("in Germany", "We sell to shops in\n\n  Germany and nowhere else.").unsupported).toEqual([]);
  });

  it.each(["in France", "Germany Austria", "", "   ", NOT_ENOUGH])("resets a field with the quote %j", (evidence) => {
    expect(countries(evidence)).toMatchObject({ proposal: { hqCountries: nothing }, unsupported: ["hqCountries"] });
  });

  it("does not treat an empty field as a failure", () => {
    expect(checkProposal(raw(), T2).unsupported).toEqual([]);
  });

  it("shows 'not enough information' for a field with a quote but no value", () => {
    expect(checkProposal(raw({ exclusions: { values: [], evidence: "energy bills" } }), T2).proposal.exclusions).toEqual(nothing);
  });

  it("drops values that are not allowed, whatever the schema let through", () => {
    const { proposal } = checkProposal(
      raw({
        industries: { values: ["machinery", "robots"], evidence: "manufacturers" },
        sizeBands: { values: ["250-500"], evidence: "large halls" },
        hqCountries: { values: ["Germany", "germany"], evidence: "Germany" },
        buyers: { values: [{ role: "boss", levels: [] }, { role: "operations", levels: ["head", "director"] }], evidence: "energy bills" },
        exclusions: { values: ["aliens"], evidence: "energy bills" },
      }),
      T2,
    );
    expect(proposal.industries.values).toEqual(["machinery"]);
    expect(proposal.sizeBands).toEqual(nothing);
    expect(proposal.hqCountries.values).toEqual(["germany"]);
    expect(proposal.buyers.values).toEqual([{ role: "operations", levels: ["director"] }]);
    expect(proposal.exclusions).toEqual(nothing);
  });

  it("maps industries and countries as written onto our lists, and names what it could not map", () => {
    const { proposal, unsupported } = checkProposal(
      raw({
        industries: { values: [" IT Services ", "robots"], evidence: "manufacturers" },
        hqCountries: { values: ["Deutschland", "germany", "UK", "Atlantis"], evidence: "Germany" },
        exclusions: { values: ["Staffing", "aliens"], evidence: "energy bills" },
        notes: "An invented remark.",
      }),
      T2,
    );
    expect(proposal.industries.values).toEqual(["information technology and services"]);
    expect(proposal.hqCountries.values).toEqual(["germany", "united kingdom"]);
    expect(proposal.exclusions.values).toEqual(["staffing and recruiting"]);
    expect(proposal.notes).toBe(`An invented remark.\n${PROFILE_NOTES.leftOut}: industry "robots", country "Atlantis", industry to leave out "aliens".`);
    expect(unsupported).toEqual([]);
  });

  it("adds no note when everything was understood", () => {
    expect(checkProposal(raw({ hqCountries: { values: ["UK", "not enough information", " "], evidence: "Germany" } }), T2).proposal.notes).toBe("");
  });

  it("applies the limit of three after mapping, so a dropped value takes no place", () => {
    const { proposal } = checkProposal(raw({ industries: { values: ["robots", "machinery", "automotive", "warehousing", "banking"], evidence: "manufacturers" } }), T2);
    expect(proposal.industries.values).toEqual(["machinery", "automotive", "warehousing"]);
  });

  it("keeps a long or endless list of dropped values short", () => {
    const { proposal } = checkProposal(raw({ hqCountries: { values: Array.from({ length: 500 }, (_, i) => `nowhere ${i} ${"x".repeat(500)}`), evidence: "Germany" } }), T2);
    expect(proposal.notes.length).toBeLessThan(1500);
    expect(proposal.notes).toContain("nowhere 0");
  });

  it("removes duplicates and joins a role named twice", () => {
    const { proposal } = checkProposal(
      raw({
        sizeBands: { values: ["11-50", "11-50", "51-200"], evidence: "60 people" },
        buyers: { values: [{ role: "operations", levels: ["director", "director"] }, { role: "operations", levels: ["manager"] }], evidence: "energy bills" },
      }),
      T2,
    );
    expect(proposal.sizeBands.values).toEqual(["11-50", "51-200"]);
    expect(proposal.buyers.values).toEqual([{ role: "operations", levels: ["director", "manager"] }]);
  });

  it("keeps at most three industries and three buyer roles, the first ones", () => {
    const { proposal } = checkProposal(
      raw({
        industries: { values: ["machinery", "machinery", "automotive", "warehousing", "banking"], evidence: "manufacturers" },
        buyers: { values: ["operations", "finance", "engineering", "sales"].map((role) => ({ role, levels: [] })), evidence: "energy bills" },
      }),
      T2,
    );
    expect(proposal.industries.values).toEqual(["machinery", "automotive", "warehousing"]);
    expect(proposal.buyers.values.map((b) => b.role)).toEqual(["operations", "finance", "engineering"]);
  });

  it("resets 'any industry' without a real quote", () => {
    const { proposal, unsupported } = checkProposal(raw({ industries: { values: [], evidence: "every industry on earth" }, industries_note: "any industry" }), T2);
    expect(proposal.industriesNote).toBeUndefined();
    expect(proposal.industries).toEqual(nothing);
    expect(unsupported).toEqual(["industries"]);
  });

  it("prefers named industries when the answer also says any industry", () => {
    const { proposal } = checkProposal(raw({ industries: { values: ["machinery"], evidence: "manufacturers" }, industries_note: "any industry" }), T2);
    expect(proposal.industries.values).toEqual(["machinery"]);
    expect(proposal.industriesNote).toBeUndefined();
  });

  it.each([null, "text", 7, [], {}])("survives an answer that is %j", (answer) => {
    expect(checkProposal(answer, T2).proposal.industries).toEqual(nothing);
  });

  it("applies the same checks to the bad saved answer", () => {
    const { proposal, unsupported } = checkProposal(savedAnswer("bad-answer"), T2);
    expect(proposal.industries).toEqual(nothing);
    expect(proposal.sizeBands.values).toEqual(["201-500"]);
    expect(unsupported).toEqual(["industries"]);
  });
});

describe("failures of the AI service", () => {
  const call = (statusCode?: number) => new APICallError({ message: "invented-secret-text", url: "https://example.com", requestBodyValues: {}, statusCode, isRetryable: false });

  it.each([
    [429, "rate_limited"],
    [401, "not_set_up"],
    [403, "not_set_up"],
    [404, "not_set_up"],
    [400, "bad_response"],
    [500, "unreachable"],
    [undefined, "unreachable"],
    [413, "unknown"],
  ])("reads status %s as %s", (status, kind) => {
    expect(toProfileError(call(status)).kind).toBe(kind);
  });

  it("looks inside the error the SDK wraps after its retries", () => {
    expect(toProfileError(new RetryError({ message: "x", reason: "maxRetriesExceeded", errors: [call(429)] })).kind).toBe("rate_limited");
  });

  it("reads a missing setting and a time-out", () => {
    expect(toProfileError(new MissingSettingError("GROQ_API_KEY")).kind).toBe("not_set_up");
    expect(toProfileError(new DOMException("slow", "TimeoutError")).kind).toBe("unreachable");
    expect(toProfileError(new Error("anything")).kind).toBe("unknown");
  });

  it("never passes on what the error said", async () => {
    const model = new MockLanguageModelV4({
      doGenerate: async () => {
        throw call(401);
      },
    });
    const result = await proposeIcp(T2, deps(model));
    expect(result).toEqual({ ok: false, error: { kind: "not_set_up", message: PROFILE_MESSAGES.not_set_up } });
    expect(JSON.stringify(result)).not.toContain("invented-secret-text");
  });
});
