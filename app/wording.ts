// DRAFT wording: every sentence here is listed in docs/WORDING.md and waits for the owner's approval.
export const UI = {
  title: "Pipefinch — demo mode",
  description: "A B2B sales workspace. This version shows invented demo data only.",
  notice: "Every person and company below is invented. No lead database is searched and no email is sent.",

  profileHeading: "Example profile (fixed for this demo)",
  profileIndustries: "Industries",
  profileSizes: "Company size",
  profileCountries: "Company HQ country",
  profileBuyers: "Buyers",
  profileLeftOut: "Left out: job titles containing",

  ruleHeading: "How fit is decided",
  ruleHigh: "High: every point is met.",
  ruleMedium: "Medium: the buyer role is met, and exactly one other point is not met or has no evidence. A known buyer level that is not asked for is always Low.",
  ruleLow: "Low: everything else.",
  ruleEvidence: "“No evidence” means the record does not say. It never counts as met.",

  listName: "Demo leads (invented), best fit first",
  reasonsName: "Reasons",
  excludedHeading: "Left out by the example profile",

  fitHigh: "High fit",
  fitMedium: "Medium fit",
  fitLow: "Low fit",

  criterionIndustry: "Industry",
  criterionSize: "Company size",
  criterionHqCountry: "Company HQ country",
  criterionRole: "Buyer role",
  criterionLevel: "Buyer level",

  outcomeMet: "met",
  outcomeNotMet: "not met",
  outcomeNoEvidence: "no evidence",
  fromJobTitle: "from job title",
} as const;
