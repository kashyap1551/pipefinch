import type { Country, Industry, JobLevel, JobRole, SizeBand } from "../leads/vocab";

// The answer keys of docs/quality/TEST-BUSINESSES.md, as data. A test compares them with the document.
// Fixed before the first measured run: never edited to fit results (a change needs a dated decision).

type Column<T> = { core: T[]; acceptable: T[]; mustNot: T[] };
const column = <T>(core: T[], acceptable: T[] = [], mustNot: T[] = []): Column<T> => ({ core, acceptable, mustNot });

export type AnswerKey = {
  industries: Column<Industry>;
  sizeBands: Column<SizeBand>;
  hqCountries: Column<Country>;
  roles: Column<JobRole>;
  levels: Column<JobLevel>;
  /** When set (T4, "any industry"), the industry rule is: all of these appear as exclusions. */
  mustExclude?: Industry[];
  /** When set (T1, H1, H3: owners), a buyer without a role counts as a core role if its levels include one of these. */
  noRoleCountsAt?: JobLevel[];
};

const NO_BEGINNERS: JobLevel[] = ["entry", "training", "unpaid"];

/**
 * The key of the case of the first real check (PF-41, the reviewer's round file): any role at owner level, and marketing and product at
 * director and vp. A CEO is "cxo" under rule 6 of the instruction text, so cxo is acceptable, not core. Fixed before it is measured.
 */
export const OWN_KEYS: Record<string, AnswerKey> = {
  O1: {
    industries: column<Industry>(["computer software"], ["information technology and services", "internet"], ["restaurants", "retail"]),
    sizeBands: column<SizeBand>(["11-50", "51-200"], ["1-10", "201-500"], ["5001-10000", "10001+"]),
    hqCountries: column<Country>(["united states", "united kingdom", "germany"]),
    roles: column<JobRole>(["marketing", "product"], [], ["finance", "legal"]),
    levels: column<JobLevel>(["owner", "director", "vp"], ["cxo"], NO_BEGINNERS),
    noRoleCountsAt: ["owner"],
  },
};

/** The key of any case the eval can ask about. */
export const keyOf = (id: string): AnswerKey => ANSWER_KEYS[id] ?? OWN_KEYS[id];

export const ANSWER_KEYS: Record<string, AnswerKey> = {
  T1: {
    industries: column<Industry>(["restaurants", "food & beverages"], ["hospitality", "retail"], ["computer software"]),
    sizeBands: column<SizeBand>(["1-10", "11-50"], ["51-200"], ["1001-5000", "5001-10000", "10001+"]),
    hqCountries: column<Country>(["germany", "austria"], ["switzerland"]),
    roles: column<JobRole>(["operations"], [], ["engineering"]),
    levels: column<JobLevel>(["owner"], ["cxo", "manager"], NO_BEGINNERS),
    noRoleCountsAt: ["owner"],
  },
  T2: {
    industries: column<Industry>(["logistics and supply chain", "warehousing"], ["machinery", "mechanical or industrial engineering", "package/freight delivery"], ["restaurants", "computer software"]),
    sizeBands: column<SizeBand>(["201-500", "501-1000"], ["51-200", "1001-5000"], ["1-10"]),
    hqCountries: column<Country>(["germany", "austria", "switzerland"]),
    roles: column<JobRole>(["operations"], ["finance", "engineering"], ["marketing"]),
    levels: column<JobLevel>(["director", "manager"], ["vp", "cxo", "owner"], NO_BEGINNERS),
  },
  T3: {
    industries: column<Industry>(["automotive"], ["electrical/electronic manufacturing", "machinery", "mechanical or industrial engineering"], ["logistics and supply chain", "retail"]),
    sizeBands: column<SizeBand>(["501-1000", "1001-5000"], ["201-500", "5001-10000"], ["1-10", "11-50"]),
    hqCountries: column<Country>(["germany", "france", "italy", "spain"], ["czechia"]),
    roles: column<JobRole>(["operations", "engineering"], ["manufacturing"], ["sales", "marketing"]),
    levels: column<JobLevel>(["director", "vp"], ["manager", "cxo"], NO_BEGINNERS),
  },
  T4: {
    industries: column<Industry>([]),
    mustExclude: ["staffing and recruiting", "human resources", "outsourcing/offshoring"],
    sizeBands: column<SizeBand>(["51-200", "201-500", "501-1000"], ["1001-5000"], ["1-10", "10001+"]),
    hqCountries: column<Country>(["germany", "sweden", "norway", "denmark", "finland"]),
    roles: column<JobRole>(["human_resources", "finance"], [], ["sales", "engineering"]),
    levels: column<JobLevel>(["director", "vp"], ["cxo", "manager"], NO_BEGINNERS),
  },
  T5: {
    industries: column<Industry>(["transportation/trucking/railroad", "logistics and supply chain"], ["package/freight delivery", "warehousing"], ["restaurants", "retail"]),
    sizeBands: column<SizeBand>(["1001-5000", "5001-10000", "10001+"], ["501-1000"], ["1-10", "11-50", "51-200"]),
    hqCountries: column<Country>(["germany", "united kingdom", "netherlands", "poland", "france"]),
    roles: column<JobRole>(["operations", "engineering"], [], ["sales", "marketing"]),
    levels: column<JobLevel>(["vp", "cxo"], ["director"], NO_BEGINNERS),
  },
  // Held out: fixed by the reviewer on 2026-12-04, before any run.
  H1: {
    industries: column<Industry>(["medical practice"], ["hospital & health care"], ["computer software"]),
    sizeBands: column<SizeBand>(["1-10", "11-50"], ["51-200"], ["1001-5000", "5001-10000", "10001+"]),
    hqCountries: column<Country>(["germany", "netherlands"], ["belgium", "austria"]),
    roles: column<JobRole>(["operations", "health"], [], ["engineering", "sales"]),
    levels: column<JobLevel>(["owner", "manager"], ["director", "cxo"], NO_BEGINNERS),
    noRoleCountsAt: ["owner"],
  },
  H2: {
    industries: column<Industry>(["banking", "insurance"], ["financial services"], ["e-learning", "education management"]),
    sizeBands: column<SizeBand>(["1001-5000", "5001-10000", "10001+"], ["501-1000"], ["1-10", "11-50"]),
    hqCountries: column<Country>(["sweden", "denmark", "norway", "finland", "belgium", "netherlands", "luxembourg"], ["iceland"]),
    roles: column<JobRole>(["human_resources", "legal"], ["finance", "operations"], ["sales", "marketing"]),
    levels: column<JobLevel>(["director", "manager"], ["vp", "cxo"], NO_BEGINNERS),
  },
  H3: {
    industries: column<Industry>(["farming"], ["wine and spirits", "ranching", "food production"], ["retail", "consumer goods"]),
    sizeBands: column<SizeBand>(["1-10", "11-50", "51-200"], ["201-500"], ["5001-10000", "10001+"]),
    hqCountries: column<Country>(["spain", "portugal", "france"], ["italy"]),
    roles: column<JobRole>(["operations"], ["manufacturing", "research"], ["sales", "marketing"]),
    levels: column<JobLevel>(["owner"], ["cxo", "director", "manager"], NO_BEGINNERS),
    noRoleCountsAt: ["owner"],
  },
};
