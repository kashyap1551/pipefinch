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
  /** When set (T1, owners), a buyer without a role counts as a core role if its levels include one of these. */
  noRoleCountsAt?: JobLevel[];
};

const NO_BEGINNERS: JobLevel[] = ["entry", "training", "unpaid"];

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
};
