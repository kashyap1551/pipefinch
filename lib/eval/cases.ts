import { EXAMPLES } from "../demo/examples";

// What the profile eval asks about: the five test businesses (also the examples on the profile page), then three HELD-OUT ones.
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

export const EVAL_CASES: readonly EvalCase[] = [...EXAMPLES, ...HELD_OUT];
