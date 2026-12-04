import type { Lead } from "../leads/types";
import type { JobLevel, JobRole } from "../leads/vocab";

// INVENTED DATA. None of these people or companies exist. The surnames are German and English words for "example" or "test",
// and every web address is on a reserved example domain. Never put a real person here.
// Since PF-8 the screens no longer show DEMO_LEADS (they show lib/demo/exampleLeads.ts); the tests still use them as a fixed
// invented set. company() and people() build both.

export type Company = Lead["company"];

export function company(name: string, domain: string, sizeRange: Company["sizeRange"], industry: string, hqCountry: string, hqCity: string): Company {
  return { name, domain, sizeRange, industry, hqCountry, hqCity };
}

const STUDIO = company("Amsel Beispiel Studio", "amsel.example.com", "1-10", "design", "germany", "leipzig");
const SOFTWARE = company("Birke Sample Software", "birke.example.org", "11-50", "computer software", "austria", "vienna");
const ROBOTICS = company("Kestrel Sample Robotics", "kestrel.example.com", "201-500", "industrial automation", "germany", "munich");
const LOGISTICS = company("Lumen Sample Logistics AG", "lumen.example.net", "501-1000", "logistics and supply chain", "switzerland", "zurich");
const MACHINES = company("Nordlicht Muster Maschinenbau", "nordlicht.example.net", "1001-5000", "mechanical or industrial engineering", "netherlands", "utrecht");

export type Row = [first: string, last: string, title: string, role: JobRole | null, levels: JobLevel[], started?: string];

const slug = (text: string) =>
  text.toLowerCase().replace(/ü/g, "ue").replace(/ö/g, "oe").replace(/ä/g, "ae").replace(/ł/g, "l").normalize("NFD").replace(/\p{M}/gu, "").replace(/[^a-z0-9]+/g, "-");

export function people(at: Company, rows: Row[], withProfile = true): Lead[] {
  return rows.map(([firstName, lastName, jobTitle, role, levels, jobStartDate]) => ({
    person: {
      fullName: `${firstName} ${lastName}`,
      firstName,
      lastName,
      jobTitle,
      role,
      levels,
      ...(withProfile ? { linkedinUrl: `https://linkedin.example.com/in/demo-${slug(`${firstName} ${lastName}`)}` } : {}),
    },
    company: at,
    ...(jobStartDate ? { jobStartDate } : {}),
    source: "demo",
  }));
}

export const DEMO_LEADS: Lead[] = [
  ...people(STUDIO, [["Jana", "Beispiel", "Geschäftsführerin", "operations", ["owner", "cxo"], "2019-04"], ["Ben", "Sample", "Freelance Designer", "creative", ["senior"]]], false),
  ...people(SOFTWARE, [
    ["Carla", "Testfeld", "Founder & CEO", "operations", ["owner", "cxo"], "2021"],
    ["David", "Muster", "Head of Sales", "sales", ["director"], "2026-06"],
    ["Elif", "Probe", "Marketing Managerin", "marketing", ["manager"], "2024-09"],
    ["Felix", "Example", "Senior Software Engineer", "engineering", ["senior"]],
  ]),
  ...people(ROBOTICS, [
    ["Greta", "Musterfrau", "Vertriebsleiterin", "sales", ["director"], "2023-01"],
    ["Hannes", "Sample", "VP Marketing", "marketing", ["vp"], "2026-10"],
    ["Ines", "Beispielhuber", "Leiterin Einkauf", "operations", ["director"], "2018-11"],
    ["Jonas", "Testmann", "Sales Development Representative", "sales", ["entry"]],
  ]),
  ...people(LOGISTICS, [
    ["Katrin", "Mustermann", "Chief Revenue Officer", "sales", ["cxo"], "2025-02"],
    ["Luca", "Probst", "Head of Revenue Operations", "sales", ["director"], "2022-07"],
    ["Mira", "Samplova", "Personalleiterin", "human_resources", ["director"]],
    // Meant to have gaps: no role and no level on the record. The role is read from the title; the level stays unknown.
    ["Noah", "Exemple", "Ansprechpartner Vertrieb DACH", null, [], "2024-03"],
  ]),
  ...people(MACHINES, [
    ["Olga", "Sampleson", "Chief Financial Officer", "finance", ["cxo"], "2020"],
    ["Paul", "Beispielmann", "Director of Sales EMEA", "sales", ["director"], "2026-09"],
    ["Quirin", "Muster", "Vertriebsleiter Region Nord", "sales", ["manager"], "2017-05"],
    ["Rosa", "Testoni", "Demand Generation Lead", "marketing", ["manager"]],
    ["Samir", "Probe", "IT-Leiter", "engineering", ["director"], "2021-10"],
    // Meant to be a weak fit: a student trainee with no buying power.
    ["Tilda", "Example", "Werkstudentin Marketing", "marketing", ["training"], "2026-10"],
  ]),
];
