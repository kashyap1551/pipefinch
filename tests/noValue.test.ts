import { MockLanguageModelV4 } from "ai/test";
import { describe, expect, it } from "vitest";
import { TEST_BUSINESSES as EXAMPLES } from "@/lib/eval/businesses";
import { PROFILE_NOTES } from "@/lib/icp/messages";
import { checkProposal, modelAnswerSchema, NO_VALUE } from "@/lib/icp/proposal";
import { proposeIcp } from "@/lib/icp/propose";
import { JOB_ROLES } from "@/lib/leads/vocab";
import { fixture } from "./helpers";

// The answer format holds no null: Groq refused a real answer over one (PF-5b). A plain allowed value means "no value", and our
// code turns it back into what it meant before. The saved answer is invented.

type Saved = { content: { type: "text"; text: string }[] };
type Answer = { industries_note: string | null; buyers: { values: { role: string | null; levels: string[] }[]; evidence: string } };

const T1 = EXAMPLES[0].description;
const saved = fixture("groq/no-values.json") as Saved;
const answer = () => JSON.parse(saved.content[0].text) as Answer;

/** The same answer as it was written before: null where it now says "none". */
function withNull(): Answer {
  const before = answer();
  before.industries_note = null;
  before.buyers.values = before.buyers.values.map((buyer) => (buyer.role === NO_VALUE ? { ...buyer, role: null } : buyer));
  return before;
}

describe("no value, said without null", () => {
  it("is one plain word that is no job role", () => {
    expect(NO_VALUE).toBe("none");
    expect(JOB_ROLES as readonly string[]).not.toContain(NO_VALUE);
  });

  it("is in the saved answer, in both places", () => {
    expect(answer().industries_note).toBe("none");
    expect(answer().buyers.values[0].role).toBe("none");
    expect(withNull().buyers.values[0].role).toBeNull();
  });

  it("gives exactly the proposal that null gave", async () => {
    const result = await proposeIcp(T1, {
      switches: { dataEnabled: false, aiEnabled: true, ownKeysEnabled: false },
      model: () => new MockLanguageModelV4({ doGenerate: async () => saved as never }),
      instructions: () => "invented instructions",
      ownerAccess: true,
      takeCall: async () => true,
    });
    const before = checkProposal(withNull(), T1);
    expect(result).toEqual({ ok: true, ...before });
    expect(before.proposal).not.toHaveProperty("industriesNote");
    expect(before.proposal.buyers.values).toEqual([
      { role: null, levels: ["owner"] },
      { role: "operations", levels: ["manager"] },
    ]);
    expect(JSON.stringify(result)).not.toContain('"none"');
  });

  it("still leaves out a buyer without a role below owner and cxo, with the same note", () => {
    const low = (role: string | null) => {
      const given = answer();
      given.buyers.values = [{ role, levels: ["manager"] }];
      return checkProposal(given, T1);
    };
    expect(low(NO_VALUE)).toEqual(low(null));
    expect(low(NO_VALUE).proposal.buyers.values).toEqual([]);
    expect(low(NO_VALUE).proposal.notes).toContain("buyer without a role (levels: manager)");
  });

  it("is what the answer format takes; null is no longer taken", () => {
    expect(modelAnswerSchema.safeParse(answer()).success).toBe(true);
    expect(modelAnswerSchema.safeParse(withNull()).success).toBe(false);
    expect(modelAnswerSchema.safeParse({ ...answer(), industries_note: null }).success).toBe(false);
  });
});

describe("notes that only say there is nothing to say", () => {
  const nothing = { values: [], evidence: "not enough information" };
  const answerWith = (notes: string, change: object = {}) => ({ industries: nothing, industries_note: NO_VALUE, sizeBands: nothing, hqCountries: nothing, buyers: nothing, exclusions: nothing, notes, ...change });

  it.each(["none", "None", "NONE", "  none  ", "\nNone\n"])("%j is treated as empty", (notes) => {
    expect(checkProposal(answerWith(notes), T1).proposal.notes).toBe("");
  });

  it.each(["None of the sizes fit.", "There is none.", "nonetheless"])("%j is kept", (notes) => {
    expect(checkProposal(answerWith(notes), T1).proposal.notes).toBe(notes);
  });

  it("leaves our own line standing alone", () => {
    const { proposal } = checkProposal(answerWith("none", { hqCountries: { values: ["Atlantis"], evidence: "Germany" } }), T1);
    expect(proposal.notes.startsWith(PROFILE_NOTES.leftOut)).toBe(true);
  });
});
