import { describe, expect, it } from "vitest";
import { plainReason } from "@/app/results/plainReason";
import { reasonCodes } from "@/app/results/wrongMail";
import { UI } from "@/app/wording";
import { reasonText } from "@/lib/csv/export";
import { JOB_LEVELS, JOB_ROLES } from "@/lib/leads/vocab";
import { judgeLead, rankLeads, reasonsFor } from "@/lib/ranking/rank";
import { checkTitleAnswer, MAX_TITLES, readingFor, unreadTitles, type TitleReadings } from "@/lib/ranking/titleAi";
import { listReading, titleKey } from "@/lib/ranking/titleRules";
import { exampleIcp, exampleLead } from "./helpers";

// PF-84: a job title the word list cannot read is read by the AI, once for all of them; our code only lets through the allowed values,
// and the ranking rule is the same as for a title the list reads. Saved answers only. Every person and company here is invented.

const lead = (jobTitle: string | null, person: object = {}) => exampleLead({ person: { ...exampleLead().person, jobTitle, role: null, levels: [], ...person } });
const icp = exampleIcp({ buyers: [{ role: "marketing", levels: ["manager"] }] });
const readings = (title: string, role: string | null, level: string | null): TitleReadings => new Map([[titleKey(title), { role: role as never, level: level as never }]]);

describe("which titles are asked about", () => {
  it("are those the word list reads nothing for, in the part the record leaves empty", () => {
    const leads = [lead("Growth Hacker"), lead("Head of Sales"), lead("Head of Revenue Excellence"), lead("Vertriebsleiter")];
    // "Head of Sales" is read in full; "Head of Revenue Excellence" has a level but no role; "Growth Hacker" has neither.
    expect(unreadTitles(leads)).toEqual(["Growth Hacker", "Head of Revenue Excellence"]);
  });

  it("leave out a title whose gaps the record fills itself", () => {
    expect(unreadTitles([lead("Growth Hacker", { role: "marketing", levels: ["manager"] })])).toEqual([]);
    expect(unreadTitles([lead("Growth Hacker", { role: "marketing" })])).toEqual(["Growth Hacker"]);
  });

  it("are asked once each, whatever the capitals, and never empty", () => {
    expect(unreadTitles([lead("Growth Hacker"), lead("growth  HACKER"), lead(""), lead(null), lead("  ")])).toEqual(["Growth Hacker"]);
  });

  it("are at most as many as one call may carry", () => {
    const many = Array.from({ length: MAX_TITLES + 30 }, (_, i) => lead(`Odd Title Number ${i}`));
    expect(unreadTitles(many)).toHaveLength(MAX_TITLES);
  });

  it("do not include a title a deliberate rule reads as nothing (an assistant is nobody's level)", () => {
    expect(unreadTitles([lead("Marketing Assistant")])).toEqual([]);
  });
});

describe("what the code lets through from the AI's answer", () => {
  const asked = ["Growth Hacker", "Head of Revenue Excellence", "Innovation Catalyst"];
  const answer = (titles: object[]) => ({ titles });

  it("keeps a role and a level of the lists, and reads 'cannot tell' as none", () => {
    const read = checkTitleAnswer(answer([{ title: "Growth Hacker", role: "marketing", level: "cannot tell" }, { title: "Head of Revenue Excellence", role: "sales", level: "director" }, { title: "Innovation Catalyst", role: "cannot tell", level: "cannot tell" }]), asked);
    expect(read.get(titleKey("Growth Hacker"))).toEqual({ role: "marketing", level: null });
    expect(read.get(titleKey("Head of Revenue Excellence"))).toEqual({ role: "sales", level: "director" });
    expect(read.get(titleKey("Innovation Catalyst"))).toEqual({ role: null, level: null });
  });

  it("throws away a role or a level that is not on the lists, one at a time", () => {
    const read = checkTitleAnswer(answer([{ title: "Growth Hacker", role: "growth", level: "director" }, { title: "Head of Revenue Excellence", role: "sales", level: "head" }]), asked);
    expect(read.get(titleKey("Growth Hacker"))).toEqual({ role: null, level: "director" });
    expect(read.get(titleKey("Head of Revenue Excellence"))).toEqual({ role: "sales", level: null });
  });

  it("throws away a value in the wrong case or with extra words, rather than guessing what was meant", () => {
    const read = checkTitleAnswer(answer([{ title: "Growth Hacker", role: "Marketing", level: "director level" }]), asked);
    expect(read.get(titleKey("Growth Hacker"))).toEqual({ role: null, level: null });
  });

  it("ignores a title that was not asked about", () => {
    const read = checkTitleAnswer(answer([{ title: "Chief Wizard", role: "engineering", level: "cxo" }]), asked);
    expect([...read.keys()].includes(titleKey("Chief Wizard"))).toBe(false);
  });

  it("holds every title asked, 'cannot tell' for one the AI left out", () => {
    const read = checkTitleAnswer(answer([{ title: "Growth Hacker", role: "marketing", level: "manager" }]), asked);
    expect([...read.keys()].sort()).toEqual(asked.map(titleKey).sort());
    expect(read.get(titleKey("Innovation Catalyst"))).toEqual({ role: null, level: null });
  });

  it("takes the first answer for a title that is answered twice", () => {
    const read = checkTitleAnswer(answer([{ title: "Growth Hacker", role: "marketing", level: "manager" }, { title: "growth hacker", role: "sales", level: "vp" }]), asked);
    expect(read.get(titleKey("Growth Hacker"))).toEqual({ role: "marketing", level: "manager" });
  });

  it.each([null, undefined, 5, "text", [], {}, { titles: "no" }, { titles: [null, 3, { title: 5 }, { title: "Growth Hacker" }] }])("survives an answer of the wrong shape: %j", (bad) => {
    const read = checkTitleAnswer(bad, asked);
    for (const value of read.values()) expect(value).toEqual({ role: null, level: null });
  });

  it("only ever holds values of the lists", () => {
    const read = checkTitleAnswer(answer(asked.map((title) => ({ title, role: "anything", level: "whatever" }))), asked);
    for (const { role, level } of read.values()) {
      expect(role === null || (JOB_ROLES as readonly string[]).includes(role)).toBe(true);
      expect(level === null || (JOB_LEVELS as readonly string[]).includes(level)).toBe(true);
    }
  });
});

describe("a title read by the list, or by the AI", () => {
  it("is read by the list first: the AI's answer is never used for a part the list reads", () => {
    const reading = readingFor(lead("Head of Sales"), readings("Head of Sales", "finance", "vp"));
    expect(reading).toEqual({ role: "sales", levels: ["director"] });
    expect(reading.byAi).toBeUndefined();
  });

  it("is filled in by the AI only where the list reads nothing, and says which part", () => {
    const reading = readingFor(lead("Head of Revenue Excellence"), readings("Head of Revenue Excellence", "sales", "vp"));
    expect(reading).toEqual({ role: "sales", levels: ["director"], byAi: { role: true } });
    const growth = readingFor(lead("Growth Hacker"), readings("Growth Hacker", "marketing", "manager"));
    expect(growth).toEqual({ role: "marketing", levels: ["manager"], byAi: { role: true, level: true } });
  });

  it("stays unread when the AI could not tell, or was not asked", () => {
    expect(readingFor(lead("Growth Hacker"), readings("Growth Hacker", null, null))).toEqual({ role: null, levels: [] });
    expect(readingFor(lead("Growth Hacker"))).toEqual({ role: null, levels: [] });
  });

  it("reads an assistant as nobody's level, the AI notwithstanding", () => {
    expect(readingFor(lead("Marketing Assistant"), readings("Marketing Assistant", "marketing", "manager")).levels).toEqual([]);
  });

  it("uses a title the owner approved before it asks the AI", () => {
    const read = listReading("Growth Hacker", [{ title: "growth HACKER", role: "marketing", level: null }]);
    expect(read).toMatchObject({ role: "marketing", roleRead: true, levelRead: false });
    expect(listReading("Growth Hacker Lead", [{ title: "Growth Hacker", role: "marketing", level: null }]).roleRead).toBe(false);
  });
});

describe("in the ranking", () => {
  const growth = lead("Growth Hacker");

  it("gives the same outcome for an AI reading as for the same reading by the list", () => {
    const byAi = reasonsFor(growth, icp, undefined, readings("Growth Hacker", "marketing", "manager"));
    const byList = reasonsFor(lead("Marketing Manager"), icp);
    expect(byAi.map((r) => [r.criterion, r.outcome])).toEqual(byList.map((r) => [r.criterion, r.outcome]));
  });

  it("marks each reason that rests on an AI reading, and no other", () => {
    const reasons = reasonsFor(growth, icp, undefined, readings("Growth Hacker", "marketing", null));
    expect(reasons.find((r) => r.criterion === "role")).toMatchObject({ outcome: "met", inferred: true, byAi: true, fieldPath: "person.jobTitle", value: "Growth Hacker" });
    expect(reasons.find((r) => r.criterion === "level")).toMatchObject({ outcome: "no evidence" });
    expect(reasons.filter((r) => r.byAi)).toHaveLength(1);
    expect(reasonsFor(lead("Marketing Manager"), icp).some((r) => r.byAi)).toBe(false);
  });

  it("never lets the AI override what the record states", () => {
    const stated = lead("Growth Hacker", { role: "finance", levels: ["director"] });
    const reasons = reasonsFor(stated, icp, undefined, readings("Growth Hacker", "marketing", "manager"));
    expect(reasons.find((r) => r.criterion === "role")).toMatchObject({ outcome: "not met", fieldPath: "person.role" });
    expect(reasons.some((r) => r.byAi)).toBe(false);
  });

  it("changes nothing at all when there are no readings", () => {
    const leads = [growth, lead("Marketing Manager"), lead("Head of Sales")];
    expect(rankLeads(leads, icp, { titles: new Map() })).toEqual(rankLeads(leads, icp));
    expect(judgeLead(growth, icp, undefined, undefined)).toEqual(judgeLead(growth, icp));
  });

  it("lifts a lead from 'no evidence' to the same fit a plain title would have", () => {
    const withAi = rankLeads([growth], icp, { titles: readings("Growth Hacker", "marketing", "manager") }).ranked[0];
    const without = rankLeads([growth], icp).ranked[0];
    expect(without.reasons.filter((r) => r.outcome === "no evidence").map((r) => r.criterion)).toEqual(expect.arrayContaining(["role", "level"]));
    expect(withAi.reasons.filter((r) => r.criterion === "role" || r.criterion === "level").every((r) => r.outcome === "met")).toBe(true);
  });
});

describe("the words about it", () => {
  const reasons = reasonsFor(lead("Growth Hacker"), icp, undefined, readings("Growth Hacker", "marketing", "manager"));
  const role = reasons.find((r) => r.criterion === "role")!;
  const level = reasons.find((r) => r.criterion === "level")!;

  it("say in the list that the role (or the level) was read by AI from the job title", () => {
    expect(plainReason(role)).toContain(UI.roleByAi);
    expect(plainReason(level)).toContain(UI.levelByAi);
    expect(plainReason(role)).not.toContain(UI.fromJobTitle);
    expect(UI.roleByAi).toBe("role read by AI from the job title");
    expect(UI.levelByAi).toBe("level read by AI from the job title");
  });

  it("are marked in the CSV and in what is sent to a webhook", () => {
    expect(reasonText(role)).toContain("role read by AI from job title");
    expect(reasonText(level)).toContain("level read by AI from job title");
    expect(reasonText(role)).not.toContain("role from job title");
    const plain = reasonsFor(lead("Marketing Manager"), icp).find((r) => r.criterion === "role")!;
    expect(reasonText(plain)).toContain("role from job title");
  });

  it("are a code of their own in a report of a wrong lead", () => {
    const ranked = rankLeads([lead("Growth Hacker")], icp, { titles: readings("Growth Hacker", "marketing", "manager") }).ranked[0];
    expect(reasonCodes(ranked)).toContain("role=met(read-by-ai)");
    expect(reasonCodes(rankLeads([lead("Marketing Manager")], icp).ranked[0])).toContain("role=met(from-job-title)");
  });
});
