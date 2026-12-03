import { COUNTRIES, INDUSTRIES, type Country, type Industry } from "./vocab";

// An industry or a country written as plain text (by the AI), turned into a value on our lists: an exact match after lowercasing
// and trimming, or one of the aliases below. Anything else is nothing: it is never guessed at. Pure; safe to load in the browser.
// The tables are ours, not a provider's. Each alias names ONE value; a word that could mean several ("manufacturing", "IT") is left out.

export const COUNTRY_ALIASES: Readonly<Record<string, Country>> = {
  uk: "united kingdom",
  "u.k.": "united kingdom",
  "the uk": "united kingdom",
  "great britain": "united kingdom",
  britain: "united kingdom",
  usa: "united states",
  us: "united states",
  "u.s.": "united states",
  "u.s.a.": "united states",
  "the us": "united states",
  "the united states": "united states",
  "united states of america": "united states",
  uae: "united arab emirates",
  holland: "netherlands",
  "the netherlands": "netherlands",
  "czech republic": "czechia",
  deutschland: "germany",
  österreich: "austria",
  oesterreich: "austria",
  schweiz: "switzerland",
  niederlande: "netherlands",
  frankreich: "france",
  italien: "italy",
  spanien: "spain",
  polen: "poland",
  belgien: "belgium",
  dänemark: "denmark",
  schweden: "sweden",
  norwegen: "norway",
  finnland: "finland",
  tschechien: "czechia",
  großbritannien: "united kingdom",
  "vereinigtes königreich": "united kingdom",
};

export const INDUSTRY_ALIASES: Readonly<Record<string, Industry>> = {
  "it services": "information technology and services",
  "information technology": "information technology and services",
  "it services and consulting": "information technology and services",
  software: "computer software",
  logistics: "logistics and supply chain",
  "supply chain": "logistics and supply chain",
  "food and beverages": "food & beverages",
  "food and beverage": "food & beverages",
  "food & beverage": "food & beverages",
  restaurant: "restaurants",
  healthcare: "hospital & health care",
  "health care": "hospital & health care",
  "hospital and health care": "hospital & health care",
  warehouse: "warehousing",
  pharma: "pharmaceuticals",
  staffing: "staffing and recruiting",
  recruiting: "staffing and recruiting",
  outsourcing: "outsourcing/offshoring",
  automobile: "automotive",
};

function mapper<T extends string>(vocabulary: readonly T[], aliases: Readonly<Record<string, T>>) {
  return (written: string): T | null => {
    const text = written.trim().toLowerCase();
    if ((vocabulary as readonly string[]).includes(text)) return text as T;
    return Object.hasOwn(aliases, text) ? aliases[text] : null;
  };
}

export const mapCountry = mapper(COUNTRIES, COUNTRY_ALIASES);
export const mapIndustry = mapper(INDUSTRIES, INDUSTRY_ALIASES);
