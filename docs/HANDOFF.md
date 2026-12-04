# Handoff

## START HERE

- **Branch:** `pf-6c-email` (made from `main`, which has PF-4 to PF-6b, merge `507d858`).
- **GitHub:** https://github.com/kashyap1551/pipefinch.git, **public**. PF-6c ends by pushing `pf-6c-email`; check `git status -sb` that it went through.
- **State on 2026-12-04:** PF-6c done except one label: a call length counts across any dash or space, look-alike characters no longer hide an invented name, the email text has rules 13 and 14, and the email eval prints every draft (docs/rounds/PF-6c-REPORT.md). **The email text's title still says DRAFT:** the permission check refused the edit that would mark it approved. `npm run verify` and `npm run e2e` green. Claude Code has never called a lead, email or AI provider.
- **Last measured runs (owner, 2026-12-04):** email, about 04:10, before PF-6c: 1 of 4 accepted (hash `fe5398b835`). Profile, about 03:20, before PF-6b: T1 to T5 2 of 5, held-out 2 of 3, 43 of 48 checks.
- **Next:** the owner's email run, `AI_ENABLED=true EMAIL_EVAL_GO=yes npm run eval:email` (new request hash `262b5e03ef`), and the profile run, `AI_ENABLED=true ICP_EVAL_GO=yes npm run eval:icp` (hash `4aee38700a`). Never tune the instructions to H1 to H3. Rounds are run with `/next-round`.

## Done

- App scaffold: Next.js 16.5.0, TypeScript strict, Tailwind 4.
- Safety: CLAUDE.md rules, .claude/settings.json rules, `npm run verify`, CI file (runs on GitHub since the PF-1c push; first result not read yet), tests with a cleared environment and blocked network.
- Core: lead record, confirmed profile (may say "any industry"; a buyer may have no role when its levels include owner or cxo), PDL search and Hunter modules, daily caps, kill switches, invented fixtures.
- Ranking with checkable reasons (lib/ranking, docs/RANKING.md). Where a record states no role or level, they may be read from the job title.
- Switches: `DATA_ENABLED`, `AI_ENABLED`, `OWN_KEYS_ENABLED`. The access code needs at least 24 characters (instrumentation.ts). Daily caps include `AI_DAILY_CALL_CAP` (default 20).
- Live data runs only on the owner's machine; the public deployment is demo only.
- Routes: `POST /api/search`, `/api/email`, `/api/profile`, `/api/draft`. The shared keys need the access code; each has a cap.
- Customer profile (lib/icp) and first-email drafts (lib/email/draft.ts, checks in draftCheck.ts, template without AI in template.ts). Instruction texts in docs/wording/: the profile one approved by the owner (2026-12-04, second version), the email one labelled DRAFT; hashes pinned in tests/aiModel.test.ts and tests/draft.test.ts. Our code puts the industry list into the profile text (lib/icp/instructions.ts).
- Pages: `/` (invented leads against a fixed profile), `/profile` (description, example or "fill it in myself" → editable profile → results; searchable industry picker in app/profile/IndustryPicker.tsx, groups in lib/leads/industryGroups.ts; up to 5 industries; the AI proposes at most 3 and code adds those its quote names, lib/icp/ownWords.ts; a warning when one is also "never sell to"), `/import` (own CSV, read in the browser). Results: pick, find email (invented for demo leads), draft EN/DE, copy, LinkedIn link, CSV download. Owner mode: access code in page memory only (app/session.tsx).
- Demo data: 20 general invented leads and 8 for each example (lib/demo).
- Eval: `npm run eval:icp -- --dry` and `npm run eval:email -- --dry` on saved answers (fixtures/groq). The profile eval asks about T1 to T5 and the held-out H1 to H3 (lib/eval/cases.ts) and counts them apart. Real runs need `ICP_EVAL_GO=yes` / `EMAIL_EVAL_GO=yes` from the owner. `--only <id>` runs one item (a real run: exactly one request). Under the profile table: the two match counts, the field score (checks passed), then one line for why each rule failed (lib/eval/explain.ts).
- A failed AI call explains itself in one line (eval output and server log, lib/ai/failure.ts); the evals add the start of Groq's `failed_generation` when it comes. tests/answerFormat.test.ts guards what the answer formats may hold: no `null`, no unions. "No value" is `"none"` (lib/icp/proposal.ts).

## Not built yet

- A lasting, shared store for the cap counter (it is in memory now).
- Settings page for a user's own keys, Apollo, email verifier route, send to HubSpot, n8n, Gmail drafts, dashboard, privacy page.
- Company-domain and title-word exclusions on the profile page.

## Next (docs/PLAN.md)

The reviewer writes the next round.

## Waiting for the owner

- Settle the first-email instruction text's label (docs/wording/EMAIL-INSTRUCTIONS.md; docs/rounds/PF-6c-REPORT.md, "Needs you").
- Approve or change the DRAFT sentences in docs/WORDING.md, the banned phrases (lib/email/draftWords.ts), the industry group names, the other PF-6a words and the PF-6b warning, the rules and word table in docs/RANKING.md, and docs/quality/TEST-BUSINESSES.md.
- Decide whether a two-word "Full Name" is split in downloads (docs/rounds/PF-4-REPORT.md, "Needs you").
- Check that the example env file names `AI_DAILY_CALL_CAP` (the builder may not open it), and change its `GROQ_MODEL` comment (docs/rounds/PF-5d-REPORT.md).
- Make sure the access code in `.env.local`, if set, has at least 24 characters.
- Send HubSpot's list of Industry options; until then HubSpot's "Industry" column is almost always empty.
- Look at the first automatic check results (GitHub → Actions).
- Points to settle on the first approved live call: docs/DECISIONS.md, "Unclear in the docs". CSV imports are untested in HubSpot, Pipedrive and Apollo.

## Good to know

- First browser test on a new machine: `npm run e2e:install`.
- Test server uses port 3200, with an invented access code and data and AI off.
- The deny rules refuse any command that names an env file, even to leave it out.
