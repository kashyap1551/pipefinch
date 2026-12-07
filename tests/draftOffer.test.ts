import { describe, expect, it } from "vitest";
import { checkDraft } from "@/lib/email/draftCheck";
import { DRAFT_REASONS } from "@/lib/email/draftMessages";
import { offerOf, offerReasons } from "@/lib/email/draftOffer";
import { draftOf, FLAW, nameOf, NO, redoRun, SEND, type SavedRedo } from "./helpersRead";
import { jobOf } from "./helpersRun";

// PF-43 (rule 19): the offer part of a draft may not tell the person whom the seller sells to. Measured on the 32 new drafts of the
// owner's run of `--redo-all` on 2026-12-07 (fixtures/demo/redoRun-2026-12-07.json, as the run printed them; invented leads only),
// which the reviewer read. Everything is offline.

const RUN = redoRun();
const saved = (name: string) => RUN.find((r) => nameOf(r) === name)!;
const targeting = (found: string) => `${DRAFT_REASONS.targeting}: “${found}”.`;

type Saved = SavedRedo;

const inputOf = (r: Saved) => jobOf(r.leadId, r.language).input;
const asDraft = draftOf;

/** The saved draft of `name` with its offer part (the third paragraph) replaced. */
function withOffer(name: string, offer: string) {
  const r = saved(name);
  const parts = r.body.split("\n\n");
  parts[2] = offer;
  return { draft: { ...asDraft(r), body: parts.join("\n\n") }, input: inputOf(r) };
}
const reasonsFor = (name: string, offer: string) => {
  const { draft, input } = withOffer(name, offer);
  return offerReasons(draft, input);
};

describe("the saved run of 2026-12-07", () => {
  it("holds 32 drafts, each in the reviewer's reading once: 12 send, 11 small flaw, 9 no", () => {
    expect(RUN).toHaveLength(32);
    expect(SEND).toHaveLength(12);
    expect(FLAW).toHaveLength(11);
    expect(NO).toHaveLength(9);
    expect([...SEND, ...FLAW, ...NO].sort()).toEqual(RUN.map(nameOf).sort());
  });

  it("has five parts in each draft, so that the offer is the third paragraph", () => {
    for (const r of RUN) expect(r.body.split("\n\n"), nameOf(r)).toHaveLength(5);
  });
});

describe("B3: measured on the saved run", () => {
  it("refuses all 9 'No' drafts, for the reason that names whom the seller sells to", () => {
    for (const name of NO) {
      const r = saved(name);
      expect(offerReasons(asDraft(r), inputOf(r)).length, name).toBeGreaterThan(0);
      expect(checkDraft(asDraft(r), inputOf(r)).filter((reason) => reason.startsWith(DRAFT_REASONS.targeting)).length, name).toBeGreaterThan(0);
    }
  });

  it("refuses none of the 23 the reviewer passed: today's checks say nothing against any of them", () => {
    for (const name of [...SEND, ...FLAW]) {
      const r = saved(name);
      expect(checkDraft(asDraft(r), inputOf(r)), name).toEqual([]);
    }
  });

  it("names the words found", () => {
    const alex = saved("Alex Sample en");
    expect(offerReasons(asDraft(alex), inputOf(alex))).toContain(targeting("mid-sized"));
    const charlie = saved("Charlie Test en");
    expect(offerReasons(asDraft(charlie), inputOf(charlie))).toEqual(expect.arrayContaining([targeting("food producers"), targeting("United Kingdom"), targeting("Ireland")]));
    const leon = saved("Leon Muster en");
    expect(offerReasons(asDraft(leon), inputOf(leon))).toEqual([targeting("machinery"), targeting("industrial automation")]);
  });
});

describe("what the check refuses in the offer", () => {
  it.each([
    ["a kind of company", "We sell it for logistics companies.", "for logistics companies"],
    ["'to … companies'", "We sell it to small companies.", "to small companies"],
    ["'for … firms'", "It is built for fintech firms.", "for fintech firms"],
    ["mid-sized", "Our tool suits mid-sized teams.", "mid-sized"],
    ["small and medium", "Made for small and medium teams.", "small and medium"],
    ["an industry of the profile, as shown", "It watches food production lines.", "food production"],
    ["a plain form of the industry", "It serves food producers and drink makers.", "food producers"],
    ["a country of the profile", "Our customers are in Ireland.", "Ireland"],
    ["a size of the profile", "It fits sites with 51–200 people.", "51–200 people"],
  ])("refuses %s", (_, offer, found) => {
    expect(reasonsFor("Rowan Test en", offer)).toContain(targeting(found));
  });

  it("refuses the German phrases", () => {
    expect(reasonsFor("Max Muster de", "Wir liefern Sensoren für Unternehmen.")).toEqual([targeting("für Unternehmen")]);
    expect(reasonsFor("Max Muster de", "Wir liefern Sensoren für mittelständische Firmen.")).toEqual([targeting("für mittelständische Firmen"), targeting("mittelständische")]);
    expect(reasonsFor("Max Muster de", "Das ist etwas für den Mittelstand.")).toEqual([targeting("für den Mittelstand")]);
    expect(reasonsFor("Max Muster de", "Wir sind im Maschinenbau zu Hause.")).toEqual([targeting("maschinenbau")]);
  });

  it("uses the reason the check has always had for whom the seller sells to", () => {
    expect(reasonsFor("Rowan Test en", "We sell it for logistics companies.")[0]).toBe("It tells the person whom you sell to: “for logistics companies”.");
  });
});

describe("what it leaves alone", () => {
  it.each([
    "It is built for finance teams that handle payments at scale.",
    "It is designed to help teams plan routes in one place.",
    "Our team is based in Gothenburg, Sweden.",
    "We are a 60-person company in Leeds, Ireland.",
    "We make sensors for your cold rooms.",
  ])("says nothing of %j", (offer) => {
    expect(reasonsFor("Rowan Test en", offer)).toEqual([]);
  });

  it("looks at the offer part only: the reason part may name the lead's own industry and country", () => {
    const r = saved("Rowan Test en");
    const parts = r.body.split("\n\n");
    parts[1] = "Your food producers in the United Kingdom need to watch cold rooms.";
    expect(offerReasons({ ...asDraft(r), body: parts.join("\n\n") }, inputOf(r))).toEqual([]);
  });

  it("reads nothing where the body has fewer than five parts", () => {
    const r = saved("Alex Sample en");
    expect(offerOf("Hello,\n\nWe sell to mid-sized companies.\n\nCall?\n\nKind regards")).toBeNull();
    expect(offerReasons({ ...asDraft(r), body: "Hello,\n\nWe sell to mid-sized companies.\n\nCall?\n\nKind regards" }, inputOf(r))).toEqual([]);
  });

  it("still reads the offer after the user's name has been added under the closing", () => {
    const r = saved("Alex Sample en");
    expect(offerReasons({ ...asDraft(r), body: `${r.body}\nJane Sample` }, inputOf(r)).length).toBeGreaterThan(0);
  });
});
