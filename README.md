# Pipefinch

A B2B sales workspace: know who to sell to this week, and why. Describe your business in two sentences, confirm an ideal-customer profile, see ranked leads with a reason you can check, and write a first email. **Pipefinch never sends emails.**

A personal portfolio project, in progress.

**The public demo uses invented data.** Every person and company in it is made up. With no settings, no lead database, email service or AI is called.

## How it works

1. **Describe** what you sell and to whom. With AI switched on, it suggests a customer profile. Without it, pick one of five examples (United States, United Kingdom, India, Sweden, Germany) or fill the form in yourself.
2. **Confirm** the profile after changing whatever is wrong. Nothing is searched before that.
3. **Read the ranking** in a table you can sort and filter. A rule written in code orders the leads (high, medium, low fit). Open a lead to see why: each reason is said in plain words, with the field of the lead record it rests on ([docs/RANKING.md](docs/RANKING.md)).
4. **Work on a lead** in its panel: look up a work email (invented for demo leads) and draft a first email in English or German. With AI off, the draft is a template made by code.
5. **Take them with you:** tick leads, then a CSV file with HubSpot or Pipedrive column names, or a send to your own webhook after you confirm ([docs/CRM-WEBHOOK.md](docs/CRM-WEBHOOK.md)).

You can also rank your own CSV list. It is read in your browser.

## Screens

Find leads, Leads, Saved lists, Import CSV, Settings and Privacy, in a sidebar (a menu button on a phone). Light and dark.

**AI does only two jobs:** suggesting the profile and drafting an email. Both answers are checked by code. Searching, ranking, import and export are plain code.

## Run it on your computer

```bash
npm install
npm run dev        # http://localhost:3000
```

No keys and no settings are needed: without them it runs as the demo.

## Tests

```bash
npm run verify                       # type check, lint, unit tests, build
npm run e2e:install                  # once: downloads the test browser
npm run e2e                          # browser tests, desktop and phone, with accessibility checks
npm run eval:icp -- --dry            # scores saved, invented AI answers; no call
npm run eval:email -- --dry          # the same for email drafts
```

The unit tests run offline: a test that tries to reach the network fails.

## Folders

| Folder | What is in it |
| - | - |
| `app/` | The pages and the four routes of our server (`app/api/`) |
| `lib/leads/`, `lib/icp/` | The lead record and the confirmed customer profile |
| `lib/ranking/` | The ranking rule |
| `lib/email/` | Email lookup rules, drafts and the checks on them |
| `lib/csv/`, `lib/crm/`, `lib/workspace/`, `lib/results/` | CSV in and out, the webhook send, what the browser saves, sorting and filtering the table |
| `lib/providers/` | Requests and answers of People Data Labs and Hunter (no keys, no network in here) |
| `lib/ai/`, `lib/eval/` | How the AI is asked, and how its answers are scored |
| `lib/limits/`, `lib/config/`, `lib/access/` | Daily caps, kill switches, the owner's access code |
| `lib/demo/` | The invented demo leads and examples |
| `fixtures/` | Invented provider answers, in the documented shapes |
| `tests/`, `e2e/` | Unit tests and browser tests |
| `docs/` | Decisions, plan, wording, round reports |

## Live features (the owner's computer only)

The public deployment is **demo only**. Live search, email lookup and AI run only on the owner's own machine, with `npm run dev` and settings in a local file that is never committed. Variable names are listed in `.env.example`.

- `DATA_ENABLED`, `AI_ENABLED`: each on only for the exact value `true`.
- `OWN_KEYS_ENABLED`: a user's own provider key is accepted only when this and `DATA_ENABLED` are both on.
- `PIPEFINCH_ACCESS_CODE`: needed to use the shared keys. At least 24 characters; the server does not start with a shorter one. `openssl rand -base64 32` makes a suitable one.
- `AI_DAILY_CALL_CAP` (default 20): how many AI calls the shared key may make in a day.

## More

- [docs/CASE-STUDY.md](docs/CASE-STUDY.md): how it was built and what the AI got wrong (draft)
- [docs/DECISIONS.md](docs/DECISIONS.md): every decision, dated, with sources
- [docs/LAUNCH-CHECKLIST.md](docs/LAUNCH-CHECKLIST.md): putting the demo online
- [docs/HANDOFF.md](docs/HANDOFF.md): where the work stands
