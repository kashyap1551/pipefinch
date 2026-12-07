import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { checkDraft } from "@/lib/email/draftCheck";
import { DRAFT_REASONS } from "@/lib/email/draftMessages";
import type { Draft, DraftInput } from "@/lib/email/draftTypes";
import { CLAIM_WORDS } from "@/lib/email/draftWords";
import { bakeryCase, warehouseCase, type EmailCase } from "@/lib/eval/emailCases";

// A draft may not claim something about the seller's offer that the seller's description does not say (PF-11).

const warehouseEn = warehouseCase("en"); // Jane Sample, Head of Operations, Kestrel Sample Logistics · seller: Lagerlicht
const warehouseDe = warehouseCase("de");
const bakeryEn = bakeryCase("en"); // Max Muster, Geschäftsführer, Bäckerei Beispiel · seller: Kassenwerk in Berlin
const bakeryDe = bakeryCase("de");

const draft = (body: string, subject = "A short question"): Draft => ({ subject, body, factsUsed: [] });
const english = (line: string) => draft(`Hello Jane Sample,\n\n${line}\n\nWould a 15-minute call next week be useful?\n\nKind regards`);
const german = (line: string) => draft(`Guten Tag Max Muster,\n\n${line}\n\nHaben Sie nächste Woche 15 Minuten für ein Gespräch?\n\nMit freundlichen Grüßen`, "Eine kurze Frage");

const claim = (found: string) => `${DRAFT_REASONS.claim}: “${found}”.`;
const englishWord = (found: string) => `${DRAFT_REASONS.english}: “${found}”.`;
const targeting = (found: string) => `${DRAFT_REASONS.targeting}: “${found}”.`;
const claimsIn = (made: Draft, input: DraftInput) => checkDraft(made, input).filter((reason) => reason.startsWith(DRAFT_REASONS.claim));
const selling = (input: DraftInput, sellerDescription: string): DraftInput => ({ ...input, sellerDescription });

// The owner's run of 2026-12-04, about 20:55 (request d653919fb8). Its console output is not in the repository, and these are NOT
// its drafts in full: they are invented drafts about the invented companies, built around the phrases docs/rounds/PF-11.md quotes.
// "‑" below is U+2011, the non-breaking hyphen the quotes are written with.
const RUN = {
  bakeryEn: draft(
    "Hello Max Muster,\n\nas Geschäftsführer at Bäckerei Beispiel you count stock every day. Kassenwerk in Berlin offers a tablet till app with real‑time stock visibility. It integrates sales and stock data in real time, without extra tools.\n\nWould a 15‑minute call next week be useful?\n\nKind regards",
    "Tablet till app for your bakery",
  ),
  bakeryDe: draft(
    "Guten Tag Max Muster,\n\nals Geschäftsführer bei Bäckerei Beispiel stehen Sie täglich vor der Herausforderung, den Bestand im Blick zu behalten. Unsere Tablet‑Kasse bietet automatisches Bestands‑Tracking und eine Echtzeit‑Übersicht, ohne zusätzliche Software.\n\nHaben Sie nächste Woche 15 Minuten für ein Gespräch?\n\nMit freundlichen Grüßen",
    "Tablet‑Kasse mit Bestands‑Tracking für Ihre Bäckerei",
  ),
  warehouseEn: draft(
    "Hello Jane Sample,\n\nyou are Head of Operations at Kestrel Sample Logistics. Lagerlicht retrofits warehouses with motion‑sensing LED lighting that cuts energy bills.\n\nWould a 15‑minute call next week be useful?\n\nKind regards",
    "Lighting that cuts energy bills in your halls",
  ),
  // As quoted: the English "motion‑sensing" in German, no blank line after the greeting, "Ich" after the comma. Not fixed here.
  warehouseDe: draft(
    "Guten Tag Jane Sample,\nIch schreibe Ihnen als Head of Operations bei Kestrel Sample Logistics. Lagerlicht rüstet Lagerhallen mit motion‑sensing LED-Beleuchtung aus, die Energiekosten senkt.\n\nHaben Sie nächste Woche 15 Minuten für ein Gespräch?\n\nMit freundlichen Grüßen",
    "LED-Beleuchtung für Ihre Lagerhalle",
  ),
};

describe("the owner's run after rule 15, rebuilt around its quoted phrases", () => {
  it("is written with the non-breaking hyphen of the quotes", () => {
    for (const quoted of ["real‑time stock visibility", "without extra tools", "integrates sales and stock data in real time"]) expect(RUN.bakeryEn.body).toContain(quoted);
    for (const quoted of ["automatisches Bestands‑Tracking", "Echtzeit‑Übersicht", "ohne zusätzliche Software", "stehen Sie täglich vor der Herausforderung"]) expect(RUN.bakeryDe.body).toContain(quoted);
    expect(RUN.bakeryDe.subject).toBe("Tablet‑Kasse mit Bestands‑Tracking für Ihre Bäckerei");
    expect(RUN.warehouseDe.body).toContain("motion‑sensing");
  });

  it("rejects the English bakery draft for its claims, and for nothing else", () => {
    expect(checkDraft(RUN.bakeryEn, bakeryEn).sort()).toEqual([claim("integrates"), claim("real time"), claim("real-time"), claim("without extra")].sort());
  });

  // Since PF-13 also for "Tracking", an English word in German.
  it("rejects the German bakery draft for its claims and its English word, and for nothing else", () => {
    expect(checkDraft(RUN.bakeryDe, bakeryDe).sort()).toEqual([claim("Echtzeit"), claim("automatisches"), claim("ohne zusätzliche"), englishWord("Bestands-Tracking")].sort());
  });

  // Since PF-13 the German one is rejected for "motion‑sensing".
  it("lets the English warehouse draft pass, and rejects the German one for its English word", () => {
    expect(checkDraft(RUN.warehouseEn, warehouseEn)).toEqual([]);
    expect(checkDraft(RUN.warehouseDe, warehouseDe)).toEqual([englishWord("motion-sensing")]);
  });

  it("words the reason like the other reasons", () => {
    expect(DRAFT_REASONS.claim).toBe("It claims something about your offer that your description does not say");
  });
});

// The words of the round file PF-11, written out again here: a word cannot drop off the list unseen.
describe("every word the list starts with", () => {
  it.each([
    "real-time", "real time", "realtime", "automatic", "automatically", "automated", "seamless", "seamlessly", "integrates", "integrated", "integration",
    "AI-powered", "cloud-based", "24/7", "without extra", "without additional", "no extra", "all-in-one", "effortless", "instant", "instantly",
  ])("rejects the English %j", (word) => {
    expect(claimsIn(english(`our offer is ${word} for you.`), warehouseEn)).toEqual([claim(word)]);
  });

  it.each([
    "Echtzeit", "automatisch", "automatisiert", "nahtlos", "integriert", "Integration", "KI-gestützt", "cloudbasiert", "rund um die Uhr", "ohne zusätzliche", "keine zusätzliche", "mühelos", "sofort",
  ])("rejects the German %j", (word) => {
    expect(claimsIn(german(`Unser Angebot ist ${word} für Sie.`), bakeryDe)).toEqual([claim(word)]);
  });
});

// The words the round file PF-13 adds. Each stands between commas: "tailor-made for" would also hold "made for".
describe("the words added after the second run", () => {
  const inEnglish = (word: string) => english(`our offer, ${word}, is here.`);
  const inGerman = (word: string) => german(`Unser Angebot, ${word}, ist für Sie da.`);

  it.each(["specifically", "specially", "designed for", "built for", "made for", "tailored", "tailor-made", "purpose-built", "significantly", "dramatically", "drastically", "substantially", "considerably", "faster"])(
    "rejects the English %j",
    (word) => {
      expect(claimsIn(inEnglish(word), warehouseEn)).toEqual([claim(word)]);
    },
  );

  it.each(["tailor made", "purpose built", "purpose‑built", "Designed for"])("rejects the other spelling %j", (word) => {
    expect(claimsIn(inEnglish(word), warehouseEn)).toHaveLength(1);
  });

  it.each(["speziell", "eigens", "konzipiert", "maßgeschneidert", "deutlich", "erheblich", "drastisch", "schnell"])("rejects the German %j", (word) => {
    expect(claimsIn(inGerman(word), bakeryDe)).toEqual([claim(word)]);
  });

  describe.each(["speziell", "konzipiert", "maßgeschneidert", "deutlich", "erheblich", "drastisch", "schnell"])("the German adjective %j", (stem) => {
    it.each(["e", "em", "en", "er", "es"])("counts with the ending %j", (ending) => {
      expect(claimsIn(inGerman(`${stem}${ending}`), bakeryDe)).toEqual([claim(`${stem}${ending}`)]);
    });
  });

  it.each(["fast", "quick", "quickly", "simplify", "especially"])("leaves the English %j alone", (word) => {
    expect(claimsIn(inEnglish(word), warehouseEn)).toEqual([]);
  });

  it.each(["fast", "kurz", "kurzes", "Spezialist", "verdeutlichen", "Schnellkasse"])("leaves the German %j alone", (word) => {
    expect(claimsIn(inGerman(word), bakeryDe)).toEqual([]);
  });

  // Until PF-18 the description here read "… lighting designed for large halls", and "built for" stayed a claim under it. The
  // owner's PF-18 rule frees both phrases under a description with "for" (tests/demoDraftsReview.test.ts), so the words changed.
  it("lets the seller's own word through, and no other", () => {
    const described = selling(warehouseEn, "We offer tailored lighting in large halls.");
    expect(claimsIn(english("our lighting is tailored to your halls."), described)).toEqual([]);
    expect(claimsIn(english("our lighting is built for your halls."), described)).toEqual([claim("built for")]);
  });
});

describe("other spellings of a claim word", () => {
  it.each([
    ["a capital", "Seamless"],
    ["all capitals", "SEAMLESS"],
    ["a plural", "integrations"],
    ["a space for the hyphen", "AI powered"],
    ["a hyphen for the space", "without-extra"],
    ["written as one word", "cloudbased"],
    ["two spaces", "real  time"],
  ])("catches %s", (_, word) => {
    expect(claimsIn(english(`our offer is ${word} for you.`), warehouseEn)).toEqual([claim(word)]);
  });

  it.each([
    ["U+2010", "‐"],
    ["U+2011", "‑"],
    ["U+2012", "‒"],
  ])("reads the hyphen %s as a hyphen", (_, h) => {
    expect(claimsIn(english(`our offer is real${h}time for you.`), warehouseEn)).toEqual([claim("real-time")]);
    expect(claimsIn(english("our offer is real-time for you."), selling(warehouseEn, `We sell real${h}time reports.`))).toEqual([]);
  });

  it.each([
    ["U+00A0", " "],
    ["U+202F", " "],
  ])("reads the no-break space %s as a space", (_, space) => {
    expect(claimsIn(english(`our offer needs no${space}extra work.`), warehouseEn)).toEqual([claim("no extra")]);
  });

  it.each(["automatische", "automatischen", "automatischem", "automatischer", "automatisches", "nahtlose", "integriertes", "mühelosen", "KI-gestützte", "cloudbasierten", "Integrationen"])(
    "catches the German form %j",
    (word) => {
      expect(claimsIn(german(`Wir bieten ${word} Dinge für Sie.`), bakeryDe)).toEqual([claim(word)]);
    },
  );

  it.each(["ohne zusätzlichen", "ohne zusätzliches", "keine zusätzlichen", "keinen zusätzlichen", "kein zusätzliches"])("catches the German phrase %j", (phrase) => {
    expect(claimsIn(german(`Das geht für Sie ${phrase} Aufwand.`), bakeryDe)).toEqual([claim(phrase)]);
  });

  it("looks at the subject too", () => {
    expect(claimsIn({ ...english("We help."), subject: "Seamless lighting for your halls" }, warehouseEn)).toEqual([claim("Seamless")]);
  });
});

describe("only whole words count", () => {
  it.each(["preinstantly", "instantlyness", "constantly", "instantaneous", "automation", "disintegrate"])("says nothing of %j", (word) => {
    expect(claimsIn(english(`our offer is ${word} for you.`), warehouseEn)).toEqual([]);
  });

  it.each(["Sofortprogramm", "Automatik", "Echtzeitdaten"])("says nothing of the German %j (a limit: compounds without a hyphen get through)", (word) => {
    expect(claimsIn(german(`Das ${word} ist für Sie.`), bakeryDe)).toEqual([]);
  });

  it("does not join two sentences into one phrase", () => {
    expect(claimsIn(english("this is real. Time is short, so we ask no. Extra words follow."), warehouseEn)).toEqual([]);
  });
});

describe("a claim the seller's description makes", () => {
  const invoicing = selling(warehouseEn, "We sell automatic invoicing to small firms.");

  it("passes", () => {
    expect(claimsIn(english("we offer automatic invoicing."), invoicing)).toEqual([]);
    expect(claimsIn(english("we offer Automatic invoicing."), invoicing)).toEqual([]);
  });

  it("does not let another claim through", () => {
    expect(claimsIn(english("we offer seamless automatic invoicing."), invoicing)).toEqual([claim("seamless")]);
  });

  it.each([
    ["real time", "real-time"],
    ["Real-Time", "realtime"],
    ["realtime", "real time"],
    ["integrations", "integration"],
    ["integration", "integrations"],
    ["all in one", "all-in-one"],
    ["automatische", "automatisches"],
    ["automatisch", "automatischen"],
  ])("with %j allows %j", (described, written) => {
    expect(claimsIn(english(`our offer is ${written} for you.`), selling(warehouseEn, `We sell ${described} things to firms.`))).toEqual([]);
  });

  // Strictly the same word: neither a translation nor a related word counts (docs/DECISIONS.md).
  it.each([
    ["real-time", "Echtzeit"],
    ["automatic", "automatically"],
    ["automatic", "automatisch"],
    ["integrated", "integrates"],
  ])("with %j does not allow %j", (described, written) => {
    expect(claimsIn(english(`our offer is ${written} for you.`), selling(warehouseEn, `We sell ${described} things to firms.`))).toEqual([claim(written)]);
  });

  it("must be a whole word there too", () => {
    expect(claimsIn(english("our offer is instant for you."), selling(warehouseEn, "We sell instantaneous things to firms."))).toEqual([claim("instant")]);
  });
});

// A company or a job may carry such a word in its name. Naming it claims nothing about the offer.
describe("the lead's own company name and job title", () => {
  const input: DraftInput = {
    ...warehouseEn,
    lead: { ...warehouseEn.lead, person: { ...warehouseEn.lead.person, jobTitle: "Integration Manager" }, company: { ...warehouseEn.lead.company, name: "Seamless Sample Logistics" } },
  };

  it("may be written", () => {
    expect(checkDraft(english("you are Integration Manager at Seamless Sample Logistics."), input)).toEqual([]);
  });

  it("may be written only as the record writes them", () => {
    expect(claimsIn(english("our Integration work and you, Integration Manager."), input)).toEqual([claim("Integration")]);
  });

  it("do not allow the same word about the offer", () => {
    expect(claimsIn(english("you are Integration Manager, and our integration is seamless."), input).sort()).toEqual([claim("integration"), claim("seamless")].sort());
  });
});

describe("the list", () => {
  it("is plain data: groups of lowercase-or-as-written spellings, none twice", () => {
    const all = CLAIM_WORDS.flat().map((word) => word.toLowerCase());
    expect(CLAIM_WORDS.every((group) => group.length > 0)).toBe(true);
    expect(new Set(all).size).toBe(all.length);
  });
});

// The owner's run of 2026-12-04, about 22:00, on pf-11-claims-check (request d653919fb8, openai/gpt-oss-120b): its four drafts
// about the invented companies, exactly as printed, copied from docs/rounds/PF-12.md. "‑" is U+2011.
const PRINTED = {
  warehouseEn: draft(
    "Hi Jane,\n\nLagerlicht retrofits warehouses with motion‑sensing LED lighting that reduces energy consumption. For a logistics operation like Kestrel Sample Logistics in Hamburg, the system can lower electricity bills while maintaining illumination in large halls. I would like to discuss how this solution could fit your operational goals.\n\nCould we schedule a brief 15‑minute call next week?\n\nBest regards",
    "Improve your warehouse energy efficiency",
  ),
  warehouseDe: draft(
    "Guten Tag Jane Sample,\n\nAls Head of Operations bei Kestrel Sample Logistics in Hamburg wissen Sie, wie wichtig die Senkung von Energiekosten in großen Logistikhallen ist. Lagerlicht retrofitet Ihre Lager mit motion‑sensing LED‑Beleuchtung, die den Stromverbrauch deutlich reduziert. Ich würde gern in einem kurzen Telefonat erläutern, wie wir bei Lagerlicht speziell für Unternehmen Ihrer Größe in der Logistikbranche unterstützen können.\n\nKönnten wir einen 15‑minütigen Termin in den nächsten Tagen finden?\n\nMit freundlichen Grüßen",
    "Energieeinsparungen im Lager mit LED‑Beleuchtung",
  ),
  bakeryDe: draft(
    "Hallo Max Muster,\n\nAls Geschäftsführer der Bäckerei Beispiel in Leipzig wissen Sie, wie wichtig ein zuverlässiges Kassensystem und eine lückenlose Bestandskontrolle sind. Unsere Tablet‑Kasse kombiniert beides und ist speziell für unabhängige Bäckereien konzipiert. Sie ermöglicht schnelle Abwicklung von Zahlungen und überwacht den Warenbestand in Echtzeit.\n\nHätten Sie 15 Minuten für ein kurzes Telefonat, um zu prüfen, ob die Lösung zu Ihren Anforderungen passt?\n\nMit freundlichen Grüßen",
    "Tablet‑Kasse mit Bestands‑Tracking für Ihre Bäckerei",
  ),
  bakeryEn: draft(
    "Hi Max Muster,\n\nAs Geschäftsführer of Bäckerei Beispiel, you oversee operations for your bakery in Leipzig. Our tablet till app includes built‑in stock tracking, which can simplify inventory management for independent bakeries like yours. Could we schedule a 15‑minute call next week to see if it fits your needs?\n\nBest regards,",
    "Tablet till app for Bäckerei Beispiel",
  ),
};

// On the run day, with the PF-11 check, only bakery-de was rejected, and only for "Echtzeit"; the other three were accepted.
// The expected results below are those of today's checks (PF-13). The drafts themselves are never changed.
describe("the owner's run after the claims check, as printed", () => {
  const run: [Draft, EmailCase, string[]][] = [
    [PRINTED.warehouseEn, warehouseEn, []],
    [PRINTED.warehouseDe, warehouseDe, [claim("speziell"), claim("deutlich"), englishWord("retrofitet"), englishWord("motion-sensing")]],
    [PRINTED.bakeryDe, bakeryDe, [claim("Echtzeit"), claim("speziell"), claim("konzipiert"), claim("schnelle"), englishWord("Bestands-Tracking")]],
    [PRINTED.bakeryEn, bakeryEn, []],
  ];

  it("holds the four drafts letter for letter as the round file prints them", () => {
    const round = readFileSync("docs/rounds/PF-12.md", "utf8");
    for (const [{ subject, body }, { id }] of run) expect(round, id).toContain(`${id}, subject: ${subject}\n\`\`\`\n${body}\n\`\`\``);
  });

  it.each(run.map(([made, input, reasons]) => [input.id, made, input, reasons] as const))("judges %s under today's checks", (_, made, input, reasons) => {
    expect(checkDraft(made, input)).toEqual(reasons);
  });
});

// The owner's run of 2026-12-05, about 00:10, on pf-13-claims (request 7b874ff92b, openai/gpt-oss-120b): its four drafts
// about the invented companies, exactly as printed, copied from docs/rounds/PF-14.md. "‑" is U+2011.
const PRINTED_RULES_14_AND_16 = {
  warehouseEn: draft(
    "Hi Jane,\n\nI see you are Head of Operations at Kestrel Sample Logistics in Hamburg, Germany. Lagerlicht retrofits warehouses with motion‑sensing LED lighting that cuts energy bills, and we serve logistics firms like yours. Would you be available for a short call next week to explore this?\n\nBest regards",
    "Improving energy efficiency at Kestrel Sample Logistics",
  ),
  warehouseDe: draft(
    "Hallo Jane Sample,\nich möchte Ihnen kurz unser Angebot vorstellen. Lagerlicht rüstet Lagerhallen mit motion‑sensing LED‑Beleuchtung nach, um den Energieverbrauch zu senken. Da Kestrel Sample Logistics als Logistik‑ und Supply‑Chain‑Unternehmen in Hamburg große Hallen betreibt, könnte unsere Lösung für Sie relevant sein. Haben Sie 15 Minuten für ein Telefonat, um mögliche Einsparungen zu besprechen?\nMit freundlichen Grüßen",
    "Energieeinsparungen für Ihre Logistikhalle in Hamburg",
  ),
  bakeryDe: draft(
    "Guten Tag Max Muster,\n\nAls Geschäftsführer der Bäckerei Beispiel in Leipzig haben Sie die Verantwortung für den täglichen Betrieb. Unser Tablet‑Kassensystem kombiniert Kasse und Bestandsverwaltung, sodass Sie den Warenbestand Ihrer Bäckerei direkt am POS im Blick behalten können. Es richtet sich an unabhängige Bäckereien wie Ihre.\n\nHätten Sie 15 Minuten für ein kurzes Telefonat, um zu prüfen, ob das System zu Ihren Abläufen passt?\n\nMit freundlichen Grüßen",
    "Kurzvorstellung unseres Tablet‑Kassensystems",
  ),
  bakeryEn: draft(
    "Hi Max Muster,\n\nOur tablet till app includes built‑in stock tracking, which can help a Geschäftsführer overseeing operations at a bakery like Bäckerei Beispiel manage inventory more efficiently. Would you be available for a brief call next week to discuss how it fits your needs?\n\nBest regards,",
    "Tablet till app with stock tracking for your bakery",
  ),
};

// On the run day the eval accepted three and rejected warehouse-de for “motion-sensing”. Today's checks are the run's checks, except for
// one: PF-36 added the check for a sentence that says whom the seller sells to, and bakery-de's "Es richtet sich an unabhängige
// Bäckereien wie Ihre" is such a sentence. That draft was accepted on the run day; today it is refused, for that reason alone.
describe("the owner's run with rules 14 and 16, as printed", () => {
  const run: [Draft, EmailCase, string[]][] = [
    [PRINTED_RULES_14_AND_16.warehouseEn, warehouseEn, []],
    [PRINTED_RULES_14_AND_16.warehouseDe, warehouseDe, [englishWord("motion-sensing")]],
    [PRINTED_RULES_14_AND_16.bakeryDe, bakeryDe, [targeting("richtet sich an")]], // PF-36 (was: no reason)
    [PRINTED_RULES_14_AND_16.bakeryEn, bakeryEn, []],
  ];

  it("holds the four drafts letter for letter as the round file prints them", () => {
    const round = readFileSync("docs/rounds/PF-14.md", "utf8");
    for (const [{ subject, body }, { id }] of run) expect(round, id).toContain(`${id}, subject: ${subject}\n\`\`\`\n${body}\n\`\`\``);
  });

  it.each(run.map(([made, input, reasons]) => [input.id, made, input, reasons] as const))("judges %s as the run did", (_, made, input, reasons) => {
    expect(checkDraft(made, input)).toEqual(reasons);
  });
});
