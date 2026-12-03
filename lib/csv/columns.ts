// Which column headers Pipefinch understands. Headers are compared in lowercase with single spaces. Where a file has several
// columns for the same field, the first in the list with something in it wins.
//
// A bare "Country", "Country/Region" or "City" is deliberately NOT here: in a contact export it is where the PERSON is, and a
// company's headquarters is a different thing (docs/DECISIONS.md, "Data providers").
//
// Sources for the provider headers are in docs/DECISIONS.md, "CSV columns". LinkedIn Sales Navigator has no export of its own, so
// there is no list for it: files made by other tools are read through the general names.

export const COLUMN_ALIASES = {
  fullName: ["full name", "person - name", "name", "contact name"],
  firstName: ["first name", "firstname", "first_name", "vorname"],
  lastName: ["last name", "lastname", "last_name", "surname", "nachname"],
  jobTitle: ["job title", "person - job title", "title", "position"],
  role: ["role"],
  levels: ["levels"],
  linkedinUrl: ["person linkedin url", "linkedin url", "linkedin profile url", "profile url", "linkedin"],
  email: ["email", "person - email", "work email", "email address", "e-mail"],
  companyName: ["company name", "organization - name", "organization name", "company", "organization", "account name", "firma", "unternehmen"],
  domain: ["company domain name", "company domain", "organization - website", "company website", "website", "website url", "domain"],
  size: ["number of employees", "# employees", "organization - number of employees", "company size", "employees", "mitarbeiter"],
  industry: ["industry", "organization - industry", "company industry", "branche"],
  hqCountry: ["company country", "company hq country", "company country/region", "firmenland"],
  hqCity: ["company city", "company hq city"],
  companyLinkedinUrl: ["company linkedin url", "organization - linkedin profile", "linkedin company page"],
  jobStartDate: ["job start date"],
  lastVerified: ["last verified"],
  emailStatus: [],
} as const satisfies Record<string, readonly string[]>;

export type ImportField = keyof typeof COLUMN_ALIASES;

export const headerKey = (header: string) => header.trim().replace(/\s+/g, " ").toLowerCase();
