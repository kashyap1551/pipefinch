import type { Country, Industry } from "../leads/vocab";

// What a German file (or a short country code) writes, turned into a value on our lists when a file is imported. DRAFT: a list of
// ours, not a provider's, for the owner to approve (docs/DECISIONS.md, PF-106). Each word names ONE value; a word that could mean
// several ("Handel", "Dienstleistung") is left out. The page says which words were read as what, so that nothing is changed unseen.

export const GERMAN_INDUSTRIES: Readonly<Record<string, Industry>> = {
  lebensmittel: "food production",
  lebensmittelindustrie: "food production",
  lebensmittelherstellung: "food production",
  süßwaren: "food production",
  backwaren: "food production",
  feinkost: "food production",
  getränke: "food & beverages",
  getränkeindustrie: "food & beverages",
  molkerei: "dairy",
  milchwirtschaft: "dairy",
  kosmetik: "cosmetics",
  logistik: "logistics and supply chain",
  spedition: "logistics and supply chain",
  gesundheitswesen: "hospital & health care",
  pflege: "hospital & health care",
  maschinenbau: "machinery",
  bauwesen: "construction",
  baugewerbe: "construction",
  softwareentwicklung: "computer software",
  großhandel: "wholesale",
  einzelhandel: "retail",
  automobilindustrie: "automotive",
  chemie: "chemicals",
  chemieindustrie: "chemicals",
  pharmaindustrie: "pharmaceuticals",
  versicherung: "insurance",
  versicherungen: "insurance",
  energieversorgung: "utilities",
  bildung: "education management",
  gastronomie: "restaurants",
  immobilien: "real estate",
  werbung: "marketing and advertising",
  landwirtschaft: "farming",
  verpackung: "packaging and containers",
  kunststoff: "plastics",
  elektrotechnik: "electrical/electronic manufacturing",
  medizintechnik: "medical devices",
  unternehmensberatung: "management consulting",
  telekommunikation: "telecommunications",
  textil: "textiles",
  möbel: "furniture",
};

/** Two-letter codes as exports write them. */
export const COUNTRY_CODES: Readonly<Record<string, Country>> = {
  de: "germany",
  at: "austria",
  ch: "switzerland",
  gb: "united kingdom",
  ie: "ireland",
  nl: "netherlands",
  fr: "france",
};
