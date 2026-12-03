# Plan: 7 days, two lanes

Lanes (as in Career Co-pilot; confirm or change, see docs/HANDOFF.md):

- **Careful lane:** anything the AI reads or writes, ranking and other rules, provider calls, keys, cost, personal data. Short plan first, owner's OK, expected values worked out by hand, tests first.
- **Fast lane:** pages, styling, wiring, scripts, docs. Build, run the checks, commit.

| Day | Careful lane | Fast lane |
| - | - | - |
| 1 — foundation (PF-1) | Domain core: lead, ICP, PDL and Hunter modules, caps, kill switches, safety tooling | Scaffold, demo data, placeholder page, CI file, docs |
| 2 — ICP builder and search | AI profile proposal (instructions as DRAFT); the search sender behind `DATA_ENABLED` and the caps | Two-sentence input, confirm screen, results list |
| 3 — ranking and email | Ranking rule in code with checkable reasons; email unlock with cap | CSV import; results and unlock screens |
| 4 — emails and export | Role-specific EN/DE emails with fact checks; own-key settings | CSV export (HubSpot/Pipedrive columns); dashboard data |
| 5 — dashboard and CRM | Send to HubSpot, n8n | Dashboard screens and styling |
| 6 — trust and quality | Privacy page; quality run | Browser tests; Gmail drafts; LinkedIn button |
| 7 — ship | Final checks | Deploy, README, case study, demo video |

Emails are never sent automatically, on any day.

## If we run late, cut in this order

1. Weekly run
2. Gmail drafts
3. Send to HubSpot
4. Dashboard polish
