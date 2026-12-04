import type { Industry } from "./vocab";

// Pipefinch's OWN groups over the lead database's industry names, so that one can be found by looking. The groups are only shown in
// the picker: no search, ranking or AI request uses them. Every name of lib/leads/vocab.ts is in exactly one group (a test checks it),
// in the order of that list. The group names are DRAFT wording, see docs/WORDING.md. Safe to load in the browser.

export type IndustryGroup = { name: string; industries: readonly Industry[] };

export const INDUSTRY_GROUPS: readonly IndustryGroup[] = [
  {
    name: "Health",
    industries: ["alternative medicine", "biotechnology", "health, wellness and fitness", "hospital & health care", "medical devices", "medical practice", "mental health care", "pharmaceuticals", "veterinary"],
  },
  {
    name: "Finance and insurance",
    industries: ["accounting", "banking", "capital markets", "financial services", "insurance", "investment banking", "investment management", "venture capital & private equity"],
  },
  {
    name: "Industry and manufacturing",
    industries: ["automotive", "aviation & aerospace", "business supplies and equipment", "chemicals", "civil engineering", "construction", "defense & space", "electrical/electronic manufacturing", "industrial automation", "machinery", "mechanical or industrial engineering", "nanotechnology", "packaging and containers", "plastics", "printing", "railroad manufacture", "shipbuilding", "textiles"],
  },
  {
    name: "Transport and logistics",
    industries: ["airlines/aviation", "import and export", "logistics and supply chain", "maritime", "package/freight delivery", "transportation/trucking/railroad", "warehousing"],
  },
  {
    name: "Food, drink and hospitality",
    industries: ["dairy", "events services", "food & beverages", "food production", "hospitality", "leisure, travel & tourism", "restaurants", "wine and spirits"],
  },
  {
    name: "Technology and media",
    industries: ["animation", "broadcast media", "computer & network security", "computer games", "computer hardware", "computer networking", "computer software", "information services", "information technology and services", "internet", "media production", "motion pictures and film", "newspapers", "online media", "publishing", "semiconductors", "telecommunications", "wireless"],
  },
  {
    name: "Retail and consumer",
    industries: ["apparel & fashion", "consumer electronics", "consumer goods", "consumer services", "cosmetics", "furniture", "luxury goods & jewelry", "retail", "sporting goods", "supermarkets", "tobacco", "wholesale"],
  },
  {
    name: "Public sector and education",
    industries: ["civic & social organization", "e-learning", "education management", "executive office", "fund-raising", "government administration", "government relations", "higher education", "individual & family services", "international affairs", "international trade and development", "judiciary", "law enforcement", "legislative office", "libraries", "military", "non-profit organization management", "philanthropy", "political organization", "primary/secondary education", "program development", "public policy", "public safety", "religious institutions", "think tanks"],
  },
  {
    name: "Professional services",
    industries: ["alternative dispute resolution", "architecture & planning", "commercial real estate", "design", "facilities services", "graphic design", "human resources", "law practice", "legal services", "management consulting", "market research", "marketing and advertising", "outsourcing/offshoring", "professional training & coaching", "public relations and communications", "real estate", "research", "security and investigations", "staffing and recruiting", "translation and localization", "writing and editing"],
  },
  {
    name: "Energy, farming and materials",
    industries: ["building materials", "environmental services", "farming", "fishery", "glass, ceramics & concrete", "mining & metals", "oil & energy", "paper & forest products", "ranching", "renewables & environment", "utilities"],
  },
  {
    name: "Arts, sport and leisure",
    industries: ["arts and crafts", "entertainment", "fine art", "gambling & casinos", "museums and institutions", "music", "performing arts", "photography", "recreational facilities and services", "sports"],
  },
];
