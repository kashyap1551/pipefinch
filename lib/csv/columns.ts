// Which column headers Pipefinch understands. Headers are compared in lowercase with single spaces. Where a file has several
// columns for the same field, the first in the list with something in it wins.
//
// A bare "Country", "Country/Region" or "City" is deliberately NOT here: in a contact export it is where the PERSON is, and a
// company's headquarters is a different thing (docs/DECISIONS.md, "Data providers").
//
// Sources for the provider headers are in docs/DECISIONS.md, "CSV columns". LinkedIn Sales Navigator has no export of its own, so
// there is no list for it: files made by other tools are read through the general names.

export const COLUMN_ALIASES = {
  fullName: ["pipefinch full name", "full name", "person - name", "name", "contact name"],
  firstName: ["person - first name", "first name", "firstname", "first_name", "vorname"],
  lastName: ["person - last name", "last name", "lastname", "last_name", "surname", "nachname"],
  // The two "person - " names here are what a Pipedrive file of ours said before PF-96.
  jobTitle: ["pipefinch job title", "job title", "person - job title", "title", "position"],
  role: ["pipefinch role", "role"],
  levels: ["pipefinch levels", "levels"],
  linkedinUrl: ["pipefinch linkedin url", "person - linkedin url", "person linkedin url", "linkedin url", "linkedin profile url", "profile url", "linkedin"],
  email: ["email", "person - email", "work email", "email address", "e-mail"],
  companyName: ["company name", "organization - name", "organization name", "company", "organization", "account name", "firma", "unternehmen"],
  domain: ["company domain name", "company domain", "organization - website", "company website", "website", "website url", "domain"],
  size: ["pipefinch company size", "number of employees", "# employees", "organization - number of employees", "company size", "employees", "mitarbeiter"],
  industry: ["pipefinch industry", "industry", "organization - industry", "company industry", "branche"],
  hqCountry: ["pipefinch company hq country", "company country", "company hq country", "company country/region", "firmenland"],
  hqCity: ["pipefinch company hq city", "company city", "company hq city"],
  companyLinkedinUrl: ["pipefinch company linkedin url", "company linkedin url", "organization - linkedin profile", "linkedin company page"],
  jobStartDate: ["pipefinch job start date", "job start date"],
  lastVerified: ["pipefinch last verified", "last verified"],
  // Only our own column: another tool's idea of "verified" is not ours.
  emailStatus: ["pipefinch email status"],
  // Our own column: the first and last name in the row were split off the full name when the file was written.
  nameSplit: ["pipefinch name split"],
} as const satisfies Record<string, readonly string[]>;

export type ImportField = keyof typeof COLUMN_ALIASES;

export const headerKey = (header: string) => header.trim().replace(/\s+/g, " ").toLowerCase();
