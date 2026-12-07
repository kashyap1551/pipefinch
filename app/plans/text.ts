// The words of the Plans page (PF-25): how Pipefinch could earn money. Nothing is sold. Approved by the owner, 2026-12-05
// (docs/WORDING.md). An item names only what the code can do: tests/plans.test.ts.

export const PLANS = {
  title: "Pipefinch — plans",
  heading: "Plans",
  intro: "Planned prices. Nothing is for sale; this page shows how Pipefinch could earn money.",
  plans: [
    {
      heading: "Free (the demo)",
      items: [
        "Invented leads for five example countries",
        "A fit for every lead with the reasons you can check",
        "Prepared first emails in English and German",
        "Export to CSV for HubSpot or Pipedrive",
        "Send to my CRM",
        "Saved lists",
        "An outreach board in your browser",
      ],
    },
    {
      heading: "Pro, €29 per user per month (planned)",
      items: [
        "Everything in Free, and:",
        "Live lead search for your own customer profile",
        "Email lookup",
        "An AI first email for any lead, checked by code; if a draft fails the check, you get a template instead",
      ],
    },
  ],
  /** After Pro (PF-41, part E3): planned only, nothing is switched on. Approved by the owner, 2026-12-07. */
  own: "Bring your own key (planned): use your own People Data Labs or Hunter key, within your own credits.",
} as const;
