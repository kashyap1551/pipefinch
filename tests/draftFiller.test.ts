import { describe, expect, it } from "vitest";
import { fillerReasons, targetingReasons } from "@/lib/email/draftCheck";
import { DRAFT_REASONS } from "@/lib/email/draftMessages";
import { FILLER_PHRASES, TARGETING_PHRASES } from "@/lib/email/draftWords";
import { bakeryCase, warehouseCase } from "@/lib/eval/emailCases";

// PF-36: the two new checks on a draft's text: an opening that talks about the writer, and a sentence that tells the person whom the
// seller is looking for. The functions are tried alone here; tests/draftHook.test.ts shows that checkDraft uses them.

// A profile that asks for companies of 201 to 5,000 people, like the one behind the German example.
const sized = (bands: ("201-500" | "501-1000" | "1001-5000" | "11-50")[]) => {
  const input = bakeryCase("de");
  return { ...input, icp: { ...input.icp, sizeBands: bands } };
};
const wide = sized(["201-500", "501-1000", "1001-5000"]);

describe("filler openings", () => {
  const ENGLISH = ["reaching out", "i am writing to you because", "i'm writing to you because", "i wanted to", "my name is", "allow me to introduce", "aligns with the responsibilities"];
  const GERMAN = ["ich wende mich an sie", "ich schreibe ihnen, weil", "mein name ist", "ich möchte mich kurz vorstellen", "erlauben sie mir"];

  it("lists exactly the twelve phrases of the round, seven in English and five in German", () => {
    expect([...FILLER_PHRASES]).toEqual([...ENGLISH, ...GERMAN]);
  });

  it.each(ENGLISH)("refuses the English phrase “%s”", (phrase) => {
    const text = `Hello Jane,\n\n${phrase.charAt(0).toUpperCase()}${phrase.slice(1)} your halls. Would a call help?`;
    expect(fillerReasons(text)).toEqual([`${DRAFT_REASONS.banned}: “${phrase}”.`]);
  });

  it.each(GERMAN)("refuses the German phrase “%s”", (phrase) => {
    const text = `Guten Tag Max Muster,\n\n${phrase.charAt(0).toUpperCase()}${phrase.slice(1)} Ihre Backstube.`;
    expect(fillerReasons(text)).toEqual([`${DRAFT_REASONS.banned}: “${phrase}”.`]);
  });

  it("sees the phrase wherever it stands, in the subject too, in capitals, and with a curly apostrophe", () => {
    expect(fillerReasons("Reaching out about your halls\n\nHello Jane,")).toHaveLength(1);
    expect(fillerReasons("Hello Jane,\n\nI’M REACHING OUT.")).toHaveLength(1);
    expect(fillerReasons("Hello Jane,\n\nI’m writing to you because of your halls.")).toHaveLength(1);
  });

  it("says nothing of a draft that begins with a reason, and does not match inside a longer word", () => {
    expect(fillerReasons("Hello Jane,\n\nYou started as Head of Operations at Kestrel Sample Logistics in October 2026. The outreach board is a different thing.")).toEqual([]);
    expect(fillerReasons("Hello Jane,\n\nOur names are on the door.")).toEqual([]);
  });
});

describe("a sentence that says whom the seller is looking for", () => {
  it("refuses the Muster Sensorik sentence the reviewer found, for both bounds and for its words", () => {
    const sentence = "Das Angebot richtet sich an Unternehmen der Maschinenbau-Branche mit 200 bis 5 000 Mitarbeitenden in Deutschland.";
    const reasons = targetingReasons(`Guten Tag Max Muster,\n\n${sentence}`, wide);
    expect(reasons).toEqual([`${DRAFT_REASONS.targeting}: “richtet sich an”.`, `${DRAFT_REASONS.targeting}: “200”.`, `${DRAFT_REASONS.targeting}: “5 000”.`]);
  });

  it("refuses a bound next to a word for employees, in either language, as the lowest or the highest number of a band", () => {
    expect(targetingReasons("It fits companies of 201-500 staff.", wide)).toHaveLength(2); // "201" and "500"
    expect(targetingReasons("It is made for firms with 1,000 employees.", wide)).toHaveLength(1);
    expect(targetingReasons("Passend für 500 Beschäftigte.", wide)).toHaveLength(1);
    expect(targetingReasons("Passend für Betriebe mit 5.000 Mitarbeiter.", wide)).toHaveLength(1);
    expect(targetingReasons("Passend für Betriebe mit 201 Mitarbeitern.", wide)).toHaveLength(1);
    expect(targetingReasons("It fits 5000 people.", wide)).toHaveLength(1);
  });

  it("keeps “a team of 300 people”, which is no bound of the profile", () => {
    expect(targetingReasons("Our team of 300 people ships to halls like yours.", wide)).toEqual([]);
    expect(targetingReasons("Unser Team aus 300 Mitarbeitenden betreut Hallen wie Ihre.", wide)).toEqual([]);
  });

  it("looks at one sentence at a time and needs a word for people in it", () => {
    expect(targetingReasons("Your site has 500 pallets. Staff are busy.", wide)).toEqual([]);
    expect(targetingReasons("Ihr Lager fasst 500 Paletten.\nMitarbeitende sind gefragt.", wide)).toEqual([]);
    expect(targetingReasons("It takes 500 pallets.", wide)).toEqual([]);
  });

  it("takes its bounds from the profile: the same sentence is fine for a profile of other sizes", () => {
    expect(targetingReasons("It fits companies of 201-500 staff.", sized(["11-50"]))).toEqual([]);
    expect(targetingReasons("It fits companies of 11-50 staff.", sized(["11-50"]))).toHaveLength(2);
    expect(targetingReasons("It fits companies of 50 people.", sized(["11-50"]))).toHaveLength(1);
  });

  it.each(["richtet sich an", "is aimed at", "aimed at companies", "target group", "zielgruppe", "ideal customer", "idealkunde"])("refuses the words “%s”", (phrase) => {
    expect(TARGETING_PHRASES).toContain(phrase);
    expect(targetingReasons(`Hello Jane,\n\nThis ${phrase} like yours.`, warehouseCase("en"))).toHaveLength(1);
  });

  it("refuses the plural forms and the German endings of those words", () => {
    expect(targetingReasons("Unsere Zielgruppen sind Hallenbetreiber.", wide)).toHaveLength(1);
    expect(targetingReasons("Unsere Idealkunden sind Hallenbetreiber.", wide)).toHaveLength(1);
    expect(targetingReasons("Our ideal customers are halls like yours.", wide)).toHaveLength(1);
  });

  it("says nothing about a draft that tells the person nothing of the seller's targeting", () => {
    expect(targetingReasons("Hello Jane,\n\nYou started as Head of Operations in October 2026. Would a 15-minute call help?", warehouseCase("en"))).toEqual([]);
  });
});
