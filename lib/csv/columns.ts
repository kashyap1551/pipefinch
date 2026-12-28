// Which column headers Pipefinch understands. Headers are compared in lowercase with single spaces. Where a file has several
// columns for the same field, the first in the list with something in it wins.
//
// A bare "Country", "Country/Region" or "City" is deliberately NOT here: in a contact export it is where the PERSON is, and a
// company's headquarters is a different thing (docs/DECISIONS.md, "Data providers").
//
// Sources for the provider headers are in docs/DECISIONS.md, "CSV columns". LinkedIn Sales Navigator has no export of its own, so
// there is no list for it: files made by other tools are read through the general names.

export const COLUMN_ALIASES = {
  fullName: ["pipefinch full name", "full name", "person - name", "name", "contact name", "vollständiger name"],
  firstName: ["person - first name", "first name", "firstname", "first_name", "vorname"],
  lastName: ["person - last name", "last name", "lastname", "last_name", "surname", "nachname", "familienname"],
  // The two "person - " names here are what a Pipedrive file of ours said before PF-96.
  jobTitle: ["pipefinch job title", "job title", "person - job title", "title", "position", "funktion", "jobtitel", "job-titel", "berufsbezeichnung", "stellenbezeichnung"],
  role: ["pipefinch role", "role"],
  levels: ["pipefinch levels", "levels"],
  linkedinUrl: ["pipefinch linkedin url", "person - linkedin url", "person linkedin url", "linkedin url", "linkedin profile url", "profile url", "linkedin"],
  email: ["email", "person - email", "work email", "email address", "e-mail", "e-mail-adresse", "e-mail adresse", "email-adresse"],
  companyName: ["company name", "organization - name", "organization name", "company", "organization", "account name", "associated company", "associated company (primary)", "firma", "firmenname", "unternehmen"],
  domain: ["company domain name", "company domain", "organization - website", "company website", "website", "website url", "domain", "webseite", "internetseite", "homepage"],
  size: ["pipefinch company size", "number of employees", "# employees", "organization - number of employees", "company size", "employees", "mitarbeiter", "anzahl mitarbeiter", "anzahl der mitarbeiter", "mitarbeiterzahl", "mitarbeiteranzahl", "beschäftigte"],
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

/**
 * Headers that MAY be a field but are not read by themselves: the page asks. A bare "Country" or "Land" is often where the person
 * is, so it is never taken for the company's headquarters unless the person says so.
 */
export const ASK_ABOUT: Readonly<Record<string, ImportField>> = {
  country: "hqCountry",
  "country/region": "hqCountry",
  land: "hqCountry",
  staat: "hqCountry",
};

/** The fields a person can set a column for on the page, in the order they are listed. */
export const CHOOSABLE = ["fullName", "firstName", "lastName", "companyName", "jobTitle", "industry", "size", "hqCountry", "domain", "email"] as const satisfies readonly ImportField[];
