import { TEST_BUSINESSES } from "./businesses";

// What the profile eval asks about: the five test businesses (lib/eval/businesses.ts), then three HELD-OUT ones.
// The held-out three are INVENTED, with keys fixed before any run (docs/quality/TEST-BUSINESSES.md). Never tune the instructions
// to them. They are not shown on any page.

export type EvalCase = { id: string; name: string; description: string };

export const HELD_OUT: readonly EvalCase[] = [
  {
    id: "H1",
    name: "Praxisplan (25 people)",
    description:
      "Praxisplan builds appointment booking and patient reminder software for private dental and medical practices in Germany and the Netherlands. Our customers are practice owners and practice managers.",
  },
  {
    id: "H2",
    name: "Lernwerk (150 people)",
    description:
      "Lernwerk sells an online compliance training platform to banks and insurance companies across the Nordics and Benelux. Our buyers are heads of compliance and HR learning managers.",
  },
  {
    id: "H3",
    name: "Feldgrün (40 people)",
    description:
      "Feldgrün makes soil sensors and an irrigation app for farms and vineyards in Spain, Portugal and southern France. We never sell to hobby gardeners or garden centres.",
  },
];

export const EVAL_CASES: readonly EvalCase[] = [...TEST_BUSINESSES, ...HELD_OUT];

/**
 * PF-41: the case of the first real check, kept apart from the eight above (their request hash and counts stay as they were). The owner's
 * description named founders, CEOs and heads of marketing or product, and the proposal came back with no buyers. THIS TEXT IS AN
 * INVENTED STAND-IN of the same shape: the exact text of the owner is not in the repository. Its key is in lib/eval/keys.ts, OWN_KEYS.
 * Asked with `--only O1`; never part of a whole run, and its saved answer (fixtures/groq/O1.json) is hand-made, not a recorded run.
 */
export const OWN_CASES: readonly EvalCase[] = [
  {
    id: "O1",
    name: "Brightlane (6 people), stand-in for the owner's own description",
    description:
      "Brightlane is a 6-person team that builds a no-code onboarding tool for SaaS startups. We sell to founders, CEOs and heads of marketing or product at SaaS startups with 10 to 200 people in the United States, the United Kingdom and Germany.",
  },
];

/** Everything `--only` may name. */
export const ASKABLE_CASES: readonly EvalCase[] = [...EVAL_CASES, ...OWN_CASES];
