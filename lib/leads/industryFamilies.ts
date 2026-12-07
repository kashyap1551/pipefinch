import { INDUSTRIES, type Industry } from "./vocab";

// Pipefinch's own plain grouping of People Data Labs' industries, so that "dairy" counts for a profile that asks for "food production".
// Not a provider's list: written by hand (PF-35), to be read by the reviewer and the owner. Each industry is in at most one family;
// an industry in none stands alone, and only its own name matches it. The groups are kept small on purpose.

export type IndustryFamily = { name: string; members: readonly Industry[] };

export const INDUSTRY_FAMILIES: readonly IndustryFamily[] = [
  { name: "food and drink", members: ["food production", "food & beverages", "dairy", "wine and spirits"] },
  { name: "farming and fishing", members: ["farming", "ranching", "fishery"] },
  { name: "logistics and transport", members: ["logistics and supply chain", "transportation/trucking/railroad", "package/freight delivery", "warehousing", "maritime"] },
  { name: "air travel", members: ["airlines/aviation", "aviation & aerospace"] },
  { name: "machinery and automation", members: ["machinery", "industrial automation", "mechanical or industrial engineering"] },
  { name: "vehicles and transport equipment", members: ["automotive", "railroad manufacture", "shipbuilding"] },
  { name: "money and investment", members: ["financial services", "banking", "capital markets", "investment banking", "investment management", "venture capital & private equity"] },
  { name: "energy", members: ["utilities", "renewables & environment", "oil & energy"] },
  { name: "software and IT", members: ["computer software", "information technology and services", "internet", "computer & network security", "computer networking"] },
  { name: "hardware and electronics", members: ["computer hardware", "semiconductors", "electrical/electronic manufacturing", "consumer electronics"] },
  { name: "telecoms", members: ["telecommunications", "wireless"] },
  { name: "health care", members: ["hospital & health care", "medical practice", "mental health care"] },
  { name: "life sciences", members: ["pharmaceuticals", "biotechnology"] },
  { name: "wellness", members: ["health, wellness and fitness", "alternative medicine"] },
  { name: "education", members: ["education management", "higher education", "primary/secondary education", "e-learning", "professional training & coaching"] },
  { name: "film, television and music", members: ["broadcast media", "media production", "motion pictures and film", "animation", "music"] },
  { name: "news and publishing", members: ["newspapers", "publishing", "writing and editing", "online media"] },
  { name: "arts and culture", members: ["fine art", "arts and crafts", "museums and institutions", "performing arts", "libraries"] },
  { name: "design", members: ["design", "graphic design"] },
  { name: "marketing and communications", members: ["marketing and advertising", "public relations and communications", "market research"] },
  { name: "law", members: ["law practice", "legal services", "alternative dispute resolution"] },
  { name: "government and policy", members: ["government administration", "government relations", "legislative office", "public policy", "political organization", "judiciary", "international affairs"] },
  { name: "defence and public safety", members: ["military", "defense & space", "law enforcement", "public safety"] },
  { name: "non-profit", members: ["non-profit organization management", "philanthropy", "fund-raising", "civic & social organization"] },
  { name: "property", members: ["real estate", "commercial real estate"] },
  { name: "construction", members: ["construction", "civil engineering", "architecture & planning", "building materials", "glass, ceramics & concrete"] },
  { name: "shops", members: ["retail", "supermarkets"] },
  { name: "trade", members: ["wholesale", "import and export", "international trade and development"] },
  { name: "fashion and textiles", members: ["apparel & fashion", "luxury goods & jewelry", "textiles"] },
  { name: "hospitality and travel", members: ["hospitality", "restaurants", "leisure, travel & tourism", "events services", "recreational facilities and services"] },
  { name: "people and recruiting", members: ["human resources", "staffing and recruiting"] },
  { name: "chemicals and plastics", members: ["chemicals", "plastics"] },
  { name: "paper and packaging", members: ["paper & forest products", "packaging and containers", "printing"] },
];

/** A name as compared: lowercase, one space between words, and "&" the same as "and". */
export const industryKey = (name: string) => name.toLowerCase().replace(/\s*&\s*/g, " and ").replace(/\s+/g, " ").trim();

const BY_KEY = new Map<string, Industry>(INDUSTRIES.map((i) => [industryKey(i), i]));

/** The industry on our list that a record's text names ("wine & spirits" is "wine and spirits"), or null when it names none. */
export const knownIndustry = (text: string | null): Industry | null => (text === null ? null : (BY_KEY.get(industryKey(text)) ?? null));

const FAMILY_OF = new Map<Industry, IndustryFamily>(INDUSTRY_FAMILIES.flatMap((family) => family.members.map((m): [Industry, IndustryFamily] => [m, family])));

/** The family an industry belongs to, or null when it stands alone. */
export const familyOf = (industry: Industry): IndustryFamily | null => FAMILY_OF.get(industry) ?? null;

/** The industries that are in no family. */
export const industriesAlone = (): Industry[] => INDUSTRIES.filter((i) => !FAMILY_OF.has(i));

/** The two industries are one and the same, whatever the "&" or the capitals. */
export const sameIndustry = (a: string, b: string) => industryKey(a) === industryKey(b);
