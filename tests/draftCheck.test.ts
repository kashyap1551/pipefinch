import { describe, expect, it } from "vitest";
import { DEMO_LEADS } from "@/lib/demo/leads";
import { checkDraft, MAX_WORDS } from "@/lib/email/draftCheck";
import { leadForDraft } from "@/lib/email/draftRequest";
import { DRAFT_REASONS } from "@/lib/email/draftMessages";
import { factValue, type Draft, type Language } from "@/lib/email/draftTypes";
import { templateDraft } from "@/lib/email/template";
import { bakeryCase, SAVED_EMAILS, warehouseCase } from "@/lib/eval/emailCases";
import { fixture } from "./helpers";

// The checks our code runs on a draft after the model. A draft with any reason against it is rejected.

const en = warehouseCase("en"); // Jane Sample, Head of Operations, Kestrel Sample Logistics, Hamburg · seller: Lagerlicht
const de = bakeryCase("de"); // Max Muster, Geschäftsführer, Bäckerei Beispiel, Leipzig · seller: Kassenwerk in Berlin

const draft = (body: string, subject = "A short question"): Draft => ({ subject, body, factsUsed: [] });
const english = (line: string) => draft(`Hello Jane Sample,\n\n${line}\n\nWould a 15-minute call next week be useful?\n\nKind regards`);
const german = (line: string) => draft(`Guten Tag Max Muster,\n\n${line}\n\nHaben Sie nächste Woche 15 Minuten für ein Gespräch?\n\nMit freundlichen Grüßen`, "Eine kurze Frage");

const against = (d: Draft, input = en) => checkDraft(d, input);
const saved = (name: string): Draft => JSON.parse((fixture(`groq/${name}.json`) as { content: { text: string }[] }).content[0].text);

describe("the saved drafts", () => {
  it.each(SAVED_EMAILS)("$file", ({ file, input, accepted }) => {
    expect(checkDraft(saved(file), input).length === 0).toBe(accepted);
  });

  it("names every reason against the made-up one", () => {
    const reasons = against(saved("email-made-up-fact")).join("\n");
    expect(reasons).toContain(`${DRAFT_REASONS.fact}: company.hqCity`);
    expect(reasons).toContain(`${DRAFT_REASONS.city}: “munich”`);
    expect(reasons).toContain(`${DRAFT_REASONS.number}: “900”`);
  });

  it("names the banned phrase", () => {
    expect(against(saved("email-banned-phrase"), de).join("\n")).toContain(`${DRAFT_REASONS.banned}: “gratuliere”`);
  });
});

describe("facts the draft says it used", () => {
  const with_ = (fieldPath: string, value: string) => ({ ...english("We help."), factsUsed: [{ fieldPath, value }] }) as Draft;

  it("must be exactly what the record says", () => {
    expect(against(with_("company.hqCity", "hamburg"))).toEqual([]);
    expect(against(with_("person.levels", "director"))).toEqual([]);
    expect(against(with_("company.hqCity", "Hamburg"))).toEqual([`${DRAFT_REASONS.fact}: company.hqCity.`]);
  });

  it("cannot rest on a field the record does not fill, or one the model was never given", () => {
    for (const [path, value] of [["jobStartDate", "2024"], ["person.linkedinUrl", ""], ["company.domain", "kestrel.example.com"], ["company.revenue", "1"]]) {
      expect(against(with_(path, value)), path).toHaveLength(1);
    }
  });

  it("reads a list field as its values joined", () => {
    expect(factValue(de.lead, "person.levels")).toBe("owner, cxo");
    expect(factValue(de.lead, "person.linkedinUrl")).toBeNull();
  });
});

describe("names that are neither in the record nor in the seller's description", () => {
  it.each([
    ["a city", "I know your team in Munich.", DRAFT_REASONS.city],
    ["a city in another spelling", "I know your team in münchen.", DRAFT_REASONS.city],
    ["a country", "I know your sites in France.", DRAFT_REASONS.country],
    ["an industry", "This matters in investment banking.", DRAFT_REASONS.industry],
    ["a job title", "As the CFO you will like this.", DRAFT_REASONS.title],
    ["another job title built on the record's words", "As Head of Marketing you will like this.", DRAFT_REASONS.title],
    ["a rearranged title", "As operations manager you will like this.", DRAFT_REASONS.title],
    ["a company with a legal form", "we work with Nordwind GmbH.", DRAFT_REASONS.company],
    ["any other name", "we work with Globex every day.", DRAFT_REASONS.name],
    ["a person", "my colleague Priya suggested you.", DRAFT_REASONS.name],
    ["a number", "we cut bills by 40 percent.", DRAFT_REASONS.number],
  ])("rejects %s", (_, line, reason) => {
    expect(against(english(line)).join("\n")).toContain(reason);
  });

  it.each([
    "you run operations in Hamburg.",
    "your halls in Germany, Austria and Switzerland matter to us.",
    "Lagerlicht is a team of 60 people.",
    "as Head of Operations at Kestrel Sample Logistics you know this.",
    "this is about LED lighting for logistics firms.",
    "German warehouses are what we know.",
    "I would like 20 minutes on Tuesday.",
  ])("accepts %j", (line) => {
    expect(against(english(line))).toEqual([]);
  });

  it.each([
    ["Hi Alex,", "Alex"],
    ["Dear Jane Miller,", "Miller"],
  ])("rejects the greeting %j", (greeting, name) => {
    expect(against(draft(`${greeting}\n\nshall we talk?`)).join("\n")).toContain(`“${name}”`);
  });

  it.each(["Hi Jane,", "Hello there,", "Dear Jane Sample,"])("accepts the greeting %j", (greeting) => {
    expect(against(draft(`${greeting}\n\nshall we talk?\n\nKind regards`))).toEqual([]);
  });

  it.each([
    ["a city", "Ich kenne Ihr Team in München.", DRAFT_REASONS.city],
    ["a country", "Wir kennen Ihre Standorte in Frankreich.", DRAFT_REASONS.country],
    ["an industry", "Das zählt im Maschinenbau.", DRAFT_REASONS.industry],
    ["a job title", "Als Abteilungsleiter kennen Sie das.", DRAFT_REASONS.title],
    ["a company with a legal form", "Wir arbeiten mit der Nordwind GmbH.", DRAFT_REASONS.company],
    ["another employer", "Sie bei Globex kennen das.", DRAFT_REASONS.name],
  ])("rejects %s in German", (_, line, reason) => {
    expect(against(german(line), de).join("\n")).toContain(reason);
  });

  it.each(["Als Geschäftsführer bei Bäckerei Beispiel kennen Sie das.", "Wir sitzen in Berlin und kennen Betriebe in Deutschland.", "Bei Interesse melden Sie sich.", "Ihre Kasse und Ihr Bestand zählen."])(
    "accepts %j",
    (line) => {
      expect(against(german(line), de)).toEqual([]);
    },
  );
});

// A model writes dashes and spaces that look like "-" and " " but are other characters. Between a call length and its word they
// count the same. Written as escapes: on screen they cannot be told apart.
describe("the length of a call, joined by any dash or space", () => {
  const JOINERS = [
    ["hyphen-minus", "-"],
    ["space", " "],
    ["U+2010 hyphen", "‐"],
    ["U+2011 non-breaking hyphen", "‑"],
    ["U+2012 figure dash", "‒"],
    ["U+2013 en dash", "–"],
    ["U+2014 em dash", "—"],
    ["U+00A0 no-break space", " "],
    ["U+202F narrow no-break space", " "],
  ] as const;
  const englishCall = (length: string) => draft(`Hello Jane Sample,\n\nwould a ${length} call next week be useful?\n\nKind regards`);
  const germanCall = (length: string) => draft(`Guten Tag Max Muster,\n\nhaben Sie nächste Woche Zeit für ein ${length}?\n\nMit freundlichen Grüßen`, "Eine kurze Frage");

  it.each(JOINERS)("takes 15 minutes across a %s", (_, joiner) => {
    expect(against(englishCall(`15${joiner}minute`))).toEqual([]);
    expect(against(englishCall(`15${joiner}min`))).toEqual([]);
    expect(against(germanCall(`15${joiner}Minuten-Gespräch`), de)).toEqual([]);
    expect(against(germanCall(`15${joiner}minütiges Gespräch`), de)).toEqual([]);
  });

  it.each(JOINERS)("still refuses more than 60 minutes across a %s", (_, joiner) => {
    expect(against(englishCall(`90${joiner}minute`))).toEqual([`${DRAFT_REASONS.number}: “90”.`]);
    expect(against(germanCall(`90${joiner}Minuten-Gespräch`), de)).toEqual([`${DRAFT_REASONS.number}: “90”.`]);
  });

  it.each(JOINERS)("still refuses a number before any other word across a %s", (_, joiner) => {
    expect(against(englishCall(`15${joiner}percent cheaper`))).toEqual([`${DRAFT_REASONS.number}: “15”.`]);
    expect(against(germanCall(`15${joiner}Prozent günstigeres Gespräch`), de)).toEqual([`${DRAFT_REASONS.number}: “15”.`]);
  });
});

// The same look-alike characters elsewhere: they must not carry an invented name past a check that reads two words.
describe("look-alike spaces and hyphens do not hide a name", () => {
  const titled = (jobTitle: string) => ({ ...de, lead: { ...de.lead, person: { ...de.lead.person, jobTitle } } });
  const greeted = (greeting: string) => draft(`${greeting}\n\nhaben Sie Zeit?\n\nMit freundlichen Grüßen`, "Eine kurze Frage");

  describe.each([
    ["U+00A0", " "],
    ["U+202F", " "],
  ])("a no-break space %s", (_, s) => {
    it.each([
      ["a job title", german(`Als Head${s}of${s}Marketing kennen Sie das.`), de, DRAFT_REASONS.title],
      ["a chief officer", german(`Als Chief${s}Revenue${s}Officer kennen Sie das.`), de, DRAFT_REASONS.title],
      ["another manager", german(`Als Sales${s}Manager kennen Sie das.`), titled("Account Manager"), DRAFT_REASONS.title],
      ["another department", german(`Als Leiter${s}Einkauf kennen Sie das.`), titled("Leiter Logistik"), DRAFT_REASONS.title],
      ["a company", german(`Wir arbeiten mit der Nordwind${s}GmbH.`), de, DRAFT_REASONS.company],
      ["an employer", german(`Sie bei${s}Globex kennen das.`), de, DRAFT_REASONS.name],
      ["a greeting", greeted(`Guten${s}Tag Alex,`), de, DRAFT_REASONS.name],
      ["a formal greeting", greeted(`Sehr${s}geehrte Alex,`), de, DRAFT_REASONS.name],
    ])("between the words of %s", (_, made, input, reason) => {
      expect(against(made, input).join("\n")).toContain(reason);
    });

    it("still lets the record's own words through", () => {
      expect(against(german(`Als Geschäftsführer bei${s}Bäckerei${s}Beispiel kennen Sie das.`), de)).toEqual([]);
      expect(against(german(`Als Head${s}of${s}Operations kennen Sie das.`), titled("Head of Operations"))).toEqual([]);
      expect(against(greeted(`Guten${s}Tag Max${s}Muster,`), de)).toEqual([]);
    });
  });

  it.each([
    ["U+2010", "‐"],
    ["U+2011", "‑"],
    ["U+2012", "‒"],
  ])("reads the hyphen %s inside a job title as a hyphen", (_, h) => {
    expect(against(german(`Als Co${h}Founder kennen Sie das.`), titled("Founder"))).toEqual([`${DRAFT_REASONS.title}: “Co-Founder”.`]);
    expect(against(german(`Als Co${h}Founder kennen Sie das.`), titled("Co-Founder"))).toEqual([]);
  });
});

describe("tone and form", () => {
  it.each([
    "I saw your post about lighting.",
    "Congrats on the new halls.",
    "I was impressed by your work.",
    "I hope this email finds you well.",
    "Just following up.",
    "Please find the details attached.",
    "We guarantee savings.",
  ])("rejects the English phrase in %j", (line) => {
    expect(against(english(line)).join("\n")).toContain(DRAFT_REASONS.banned);
  });

  it.each(["Ich habe gesehen, dass Sie wachsen.", "Herzlichen Glückwunsch.", "Ich bin beeindruckt.", "Die Details finden Sie im Anhang.", "Anbei mehr dazu.", "Wie besprochen melde ich mich bei Ihnen."])(
    "rejects the German phrase in %j",
    (line) => {
      expect(against(german(line), de).join("\n")).toContain(DRAFT_REASONS.banned);
    },
  );

  it.each(["See https://example.com for more.", "See www.example.org today.", "Visit lagerlicht.example.com now.", "Write to jane.sample@example.com instead."])("rejects the link in %j", (line) => {
    expect(against(english(line)).join("\n")).toContain(DRAFT_REASONS.link);
  });

  it.each([
    ["Ms", english("Ms Sample, this is for you.")],
    ["Frau", german("Frau Muster, das ist für Sie.")],
    ["Dr", english("Dr Sample, this is for you.")],
  ])("rejects a guessed form of address: %s", (_, d) => {
    expect(against(d, d.body.startsWith("Guten") ? de : en).join("\n")).toContain(DRAFT_REASONS.address);
  });

  it("rejects German that says du, or never says Sie", () => {
    expect(against(german("Hast du Interesse an Ihrer Kasse?"), de).join("\n")).toContain(DRAFT_REASONS.informal);
    expect(against(draft("Guten Tag Max Muster,\n\nein kurzes Gespräch wäre schön.\n\nMit freundlichen Grüßen", "Frage"), de)).toEqual([DRAFT_REASONS.noSie]);
  });

  it(`takes ${MAX_WORDS} words and no more`, () => {
    const words = (count: number) => draft(`${["Hello", ...Array.from({ length: count - 3 }, () => "word")].join(" ")}\n\nKind regards`);
    expect(MAX_WORDS).toBe(120);
    expect(against(words(120))).toEqual([]);
    expect(against(words(121))).toEqual([DRAFT_REASONS.long]);
  });

  it("limits the subject, and wants both parts", () => {
    expect(against(draft("Hello,\n\nshall we talk?\n\nKind regards", `Word ${"word ".repeat(29)}`))).toEqual([DRAFT_REASONS.subject]);
    expect(against(draft("  ", "A question"))).toEqual([DRAFT_REASONS.empty]);
    expect(against(draft("shall we talk?", ""))).toEqual([DRAFT_REASONS.empty]);
  });

  it("checks the subject like the text", () => {
    expect(against({ ...english("We help."), subject: "A question about Munich" }).join("\n")).toContain(DRAFT_REASONS.city);
  });
});

describe("a subject written without any capital letter", () => {
  const withSubject = (subject: string) => against({ ...english("We help."), subject });

  it("is rejected, with that one reason", () => {
    expect(DRAFT_REASONS.subjectCase).toBe("Its subject has no capital letter.");
    expect(withSubject("tablet till app for your bakery")).toEqual([DRAFT_REASONS.subjectCase]);
    expect(against({ ...german("Wir helfen."), subject: "kurze frage an ihre bäckerei" }, de)).toEqual([DRAFT_REASONS.subjectCase]);
  });

  it("lets a subject that starts with a capital letter pass", () => {
    expect(withSubject("Tablet till app for your bakery")).toEqual([]);
    expect(against({ ...german("Wir helfen."), subject: "LED-Beleuchtung für Ihre Lagerhalle" }, de)).toEqual([]);
    expect(against({ ...german("Wir helfen."), subject: "Über Ihre Kasse" }, de)).toEqual([]);
  });

  it.each(["15", "15 – 20?", "???"])("says nothing of a subject without letters: %j", (subject) => {
    expect(withSubject(subject)).not.toContain(DRAFT_REASONS.subjectCase);
  });

  // "ihre" in lower case can be right in the text ("Bäckereien und ihre Kunden"), so the text is not checked for it.
  it("looks at the subject only", () => {
    expect(against(german("Wir kennen Bäckereien und ihre Kunden."), de)).toEqual([]);
  });
});

describe("the template draft, made by code", () => {
  const cases = [...DEMO_LEADS, en.lead, de.lead];

  it.each(["en", "de"] as Language[])("passes our own checks for every invented lead (%s)", (language) => {
    for (const lead of cases) {
      const made = templateDraft(lead, language);
      // PF-36: judged with the lead as a draft request carries it, so that a lead new in role has its start as a fact (was: the raw lead).
      expect(checkDraft(made, { ...en, lead: leadForDraft(lead), language }), `${lead.person.fullName}: ${made.body}`).toEqual([]);
    }
  });

  it("is built from the record's fields and lists them", () => {
    expect(templateDraft(en.lead, "en")).toEqual({
      subject: "A question for Kestrel Sample Logistics",
      // PF-36: the first line gives the job, not "I am writing to you because …".
      body: "Hello Jane Sample,\n\nYou work as Head of Operations at Kestrel Sample Logistics.\n\n[Add one sentence about what you offer and why it matters for this job.]\n\nWould a 15-minute call next week be useful?\n\nKind regards\n[Your name]",
      factsUsed: [
        { fieldPath: "person.fullName", value: "Jane Sample" },
        { fieldPath: "person.jobTitle", value: "Head of Operations" },
        { fieldPath: "company.name", value: "Kestrel Sample Logistics" },
      ],
    });
    expect(templateDraft(de.lead, "de").body).toContain("Sie sind als Geschäftsführer bei Bäckerei Beispiel tätig.");
  });

  it("leaves out a job title the record does not state", () => {
    const untitled = { ...en.lead, person: { ...en.lead.person, jobTitle: null } };
    const made = templateDraft(untitled, "en");
    expect(made.body).toContain("You work at Kestrel Sample Logistics.");
    expect(made.factsUsed.map((f) => f.fieldPath)).toEqual(["person.fullName", "company.name"]);
  });

  // PF-36: a lead that is new in role gets the start as the first line, by code, in the language of the draft.
  describe("for a lead that is new in role", () => {
    const started = { ...en.lead, source: "demo" as const, jobStartDate: "2026-10" }; // against the demo's fixed day, 6 December 2026
    const untitled = { ...started, person: { ...started.person, jobTitle: null } };

    it("opens with the start as a plain fact, in English", () => {
      const made = templateDraft(started, "en");
      expect(made.body).toContain("Hello Jane Sample,\n\nYou started as Head of Operations at Kestrel Sample Logistics in October 2026.\n\n[Add");
      expect(made.factsUsed).toContainEqual({ fieldPath: "person.startedInRole", value: "October 2026" });
      expect(templateDraft(untitled, "en").body).toContain("You started at Kestrel Sample Logistics in October 2026.");
    });

    it("opens with the start as a plain fact, in German, with the month in German", () => {
      const made = templateDraft({ ...started, company: de.lead.company }, "de");
      expect(made.body).toContain("Sie sind seit Oktober 2026 als Head of Operations bei Bäckerei Beispiel tätig.");
      expect(made.factsUsed).toContainEqual({ fieldPath: "person.startedInRole", value: "October 2026" });
      expect(templateDraft(untitled, "de").body).toContain("Sie sind seit Oktober 2026 bei Kestrel Sample Logistics tätig.");
    });

    it("says nothing of it for a lead that is not new in role, or whose date is older", () => {
      const old = { ...started, jobStartDate: "2026-05" };
      for (const lead of [old, en.lead]) {
        expect(templateDraft(lead, "en").body).not.toContain("started");
        expect(templateDraft(lead, "en").factsUsed.map((f) => f.fieldPath)).not.toContain("person.startedInRole");
      }
    });

    it("uses the start the draft request already carries, whatever the clock", () => {
      const carried = leadForDraft(started);
      expect(carried.person.startedInRole).toBe("October 2026");
      expect(templateDraft(carried, "en", new Date("2030-01-01T00:00:00Z")).body).toContain("in October 2026.");
    });

    it("follows the clock for a lead that is not an invented one", () => {
      const real = { ...started, source: "pdl" as const };
      expect(templateDraft(real, "en", new Date("2026-12-07T12:00:00Z")).body).toContain("in October 2026.");
      expect(templateDraft(real, "en", new Date("2027-03-01T12:00:00Z")).body).not.toContain("started");
    });
  });
});
