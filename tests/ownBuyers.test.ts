import { describe, expect, it } from "vitest";
import { MockLanguageModelV4 } from "ai/test";
import { OWNER_RUN } from "@/lib/ai/allowance";
import { OWN_CASES } from "@/lib/eval/cases";
import { OWN_KEYS } from "@/lib/eval/keys";
import { runEval } from "@/lib/eval/run";
import { scoreProposal } from "@/lib/eval/score";
import { namedBuyers } from "@/lib/icp/ownBuyers";
import { proposeIcp, type ProposeDeps } from "@/lib/icp/propose";
import { checkProposal, NOT_ENOUGH } from "@/lib/icp/proposal";
import { fixture } from "./helpers";

// PF-41, part C: the owner's first real check gave a profile with NO buyers although the description named founders, CEOs and heads of
// marketing or product. The checks empty a field whose quote is not an exact piece of the description; our code now reads the buyers
// the description names, but only for a field that would be empty. Every person and company here is invented.

const [O1] = OWN_CASES;
const ON = { ownBuyers: true };
const nothing = { values: [], evidence: NOT_ENOUGH };
const answer = (buyers: unknown) => ({ industries: nothing, industries_note: "none", sizeBands: nothing, hqCountries: nothing, buyers, exclusions: nothing, notes: "" });
const read = (description: string) => namedBuyers(description);

describe("the buyers a description names", () => {
  it("the first real check's shape: founders, CEOs and heads of marketing or product", () => {
    const found = read(O1.description)!;
    expect(found.buyers).toEqual([
      { role: null, levels: ["owner", "cxo"] },
      { role: "marketing", levels: ["director"] },
      { role: "product", levels: ["director"] },
    ]);
    // The words they rest on are an exact piece of the description.
    expect(found.evidence).toBe("founders, CEOs and heads of marketing or product");
    expect(O1.description).toContain(found.evidence);
  });

  it("reads the titles of the five test businesses' kind: X directors, X heads, VPs of X", () => {
    expect(read("We sell to HR directors and finance heads in Germany.")!.buyers).toEqual([
      { role: "human_resources", levels: ["director"] },
      { role: "finance", levels: ["director"] },
    ]);
    expect(read("Our buyers are VPs of fleet operations and CIOs.")!.buyers).toEqual([{ role: "engineering", levels: ["cxo"] }]);
    expect(read("We sell to the VP of sales and the head of marketing.")!.buyers).toEqual([
      { role: "sales", levels: ["vp"] },
      { role: "marketing", levels: ["director"] },
    ]);
    expect(read("Our customers are practice owners and practice managers.")!.buyers).toEqual([{ role: null, levels: ["owner"] }]);
  });

  it("reads the German forms", () => {
    expect(read("Wir verkaufen an Gründer, Geschäftsführer, Marketingleiter und Vertriebsleiterinnen in Deutschland.")!.buyers).toEqual([
      { role: null, levels: ["owner", "cxo"] },
      { role: "marketing", levels: ["director"] },
      { role: "sales", levels: ["director"] },
    ]);
    expect(read("Unsere Ansprechpartner sind Leiter Produkt und Inhaberinnen.")!.buyers).toEqual([
      { role: "product", levels: ["director"] },
      { role: null, levels: ["owner"] },
    ]);
  });

  it("names the chiefs of a department with their level", () => {
    expect(read("We sell to CMOs and the Chief Financial Officer.")!.buyers).toEqual([
      { role: "marketing", levels: ["cxo"] },
      { role: "finance", levels: ["cxo"] },
    ]);
  });

  it("proposes at most three buyers, in the order they are named", () => {
    const found = read("We sell to heads of marketing, sales, finance and product.")!;
    expect(found.buyers.map((b) => b.role)).toEqual(["marketing", "sales", "finance"]);
  });

  it("quotes separate pieces each in marks when other words stand between them", () => {
    const found = read("We sell to founders of small shops. The people we call on are heads of product.")!;
    expect(found.evidence).toBe("“founders” and “heads of product”");
  });

  it("is not fooled by the seller's own title, or by a word that only holds a title", () => {
    expect(read("I'm the founder of Brightlane and we sell tablet tills to cafés.")).toBeNull();
    expect(read("Brightlane's CEO of Brightlane started it. We sell to cafés.")).toBeNull();
    expect(read("Our CEO built it. We sell to bakeries.")).toBeNull();
    expect(read("We sell to homeowners and shopkeepers.")).toBeNull();
    expect(read("We sell tablet tills to cafés and bakeries.")).toBeNull();
    // A title that names no level of ours on its own is no buyer ("head of it" is not the IT department).
    expect(read("We sell to people who head up it.")).toBeNull();
  });

  it("keeps founders as buyers when they are named in the plural, even before 'at <Company>'", () => {
    expect(read("We sell to founders at Berlin startups.")!.buyers).toEqual([{ role: null, levels: ["owner"] }]);
  });
});

describe("a proposal whose buyers the checks emptied", () => {
  const broken = answer({ values: [{ role: "none", levels: ["owner", "cxo"] }, { role: "marketing", levels: ["director"] }], evidence: "founders, CEOs, heads of marketing or product" });

  it("gets the buyers the description names, with their words, and still says the model's quote was refused", () => {
    const { proposal, unsupported } = checkProposal(broken, O1.description, ON);
    expect(proposal.buyers).toEqual({
      values: [
        { role: null, levels: ["owner", "cxo"] },
        { role: "marketing", levels: ["director"] },
        { role: "product", levels: ["director"] },
      ],
      evidence: "founders, CEOs and heads of marketing or product",
    });
    expect(unsupported).toEqual(["buyers"]);
  });

  it("also when the quote is right but no value is on our lists", () => {
    const { proposal, unsupported } = checkProposal(answer({ values: [{ role: "visionary", levels: ["owner"] }], evidence: "founders, CEOs and heads of marketing or product" }), O1.description, ON);
    expect(proposal.buyers.values).toHaveLength(3);
    expect(unsupported).toEqual([]);
  });

  it("stays empty, as before, when the description names no buyer", () => {
    const { proposal } = checkProposal(broken, "We sell tablet tills to cafés and bakeries in Germany.", ON);
    expect(proposal.buyers).toEqual({ values: [], evidence: NOT_ENOUGH });
  });
});

describe("a proposal with buyers the model gave and the checks kept", () => {
  it("is not changed, but a buyer of another role the description names is added after it (PF-100b)", () => {
    const given = answer({ values: [{ role: "marketing", levels: ["vp"] }], evidence: "heads of marketing or product" });
    const { proposal, unsupported } = checkProposal(given, O1.description, ON);
    expect(proposal.buyers.values[0]).toEqual({ role: "marketing", levels: ["vp"] });
    expect(proposal.buyers.values.map((b) => b.role)).toEqual(["marketing", null, "product"]);
    expect(proposal.buyers.evidence).toBe("founders, CEOs and heads of marketing or product");
    expect(unsupported).toEqual([]);
  });
});

describe("the first real check's case, on its saved answer", () => {
  it("is a hand-made answer in the failing shape: its quote is not in the description", () => {
    const text = (fixture("groq/O1.json") as { content: { text: string }[] }).content[0].text;
    const quote = JSON.parse(text).buyers.evidence as string;
    expect(O1.description).not.toContain(quote);
  });

  it("had no buyers before (roles fail), has them now (roles and levels pass), and the model's quote still counts against it", () => {
    const text = (fixture("groq/O1.json") as { content: { text: string }[] }).content[0].text;
    const after = checkProposal(JSON.parse(text), O1.description, ON);
    const before = { ...after, proposal: { ...after.proposal, buyers: { values: [], evidence: NOT_ENOUGH } } };
    const was = scoreProposal(before.proposal, after.unsupported, OWN_KEYS.O1).rules;
    const now = scoreProposal(after.proposal, after.unsupported, OWN_KEYS.O1).rules;
    expect(was).toMatchObject({ industries: true, sizes: true, countries: true, roles: false, quotes: false });
    expect(now).toMatchObject({ industries: true, sizes: true, countries: true, roles: true, levels: true, quotes: false });
  });

  it("is asked with --only O1 (saved answers) and counts the model and the checks alone: no buyers, so the roles fail; and not by a whole run", async () => {
    const lines: string[] = [];
    await expect(runEval(["--dry", "--only", "O1"], {}, { log: (line) => void lines.push(line) })).resolves.toBe(0);
    expect(lines.join("\n")).toMatch(/^\| O1 \| yes \| yes \| yes \| no \| yes \| no \| no \|$/m);
    expect(lines).toContain("Field score: 4 of 6 checks passed");
    const whole: string[] = [];
    await runEval(["--dry"], {}, { log: (line) => void whole.push(line) });
    expect(whole.join("\n")).not.toContain("| O1 |");
  });
});

describe("the profile the page shows", () => {
  const deps = (ownBuyers?: boolean): ProposeDeps => ({
    ...OWNER_RUN,
    switches: { dataEnabled: false, aiEnabled: true, ownKeysEnabled: false },
    model: () => new MockLanguageModelV4({ doGenerate: async () => fixture("groq/O1.json") as never }),
    instructions: () => "invented instructions",
    ...(ownBuyers === undefined ? {} : { ownBuyers }),
  });

  it("holds the buyers the description names, though the model's quote was refused", async () => {
    const result = await proposeIcp(O1.description, deps(true));
    expect(result.ok && result.proposal.buyers.values.map((b) => b.role)).toEqual([null, "marketing", "product"]);
    expect(result.ok && result.proposal.buyers.evidence).toBe("founders, CEOs and heads of marketing or product");
    expect(result.ok && result.unsupported).toEqual(["buyers"]);
  });

  it("holds none when the reading is off, which is how the evals count", async () => {
    for (const set of [undefined, false]) {
      const result = await proposeIcp(O1.description, deps(set));
      expect(result.ok && result.proposal.buyers).toEqual({ values: [], evidence: NOT_ENOUGH });
    }
  });
});
