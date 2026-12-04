# Handoff

## START HERE

- **Branch:** `pf-8-crm-ui` (made from `main` at 6d63825). Pushed on 2026-12-04. Not yet merged into `main`; see docs/rounds/PF-8-REPORT.md.
- **GitHub:** https://github.com/kashyap1551/pipefinch.git, **public**. PR #6 (PF-6c and PF-7N) is merged into `main`, which is live as the demo at pipefinch.vercel.app (round file PF-8).
- **State on 2026-12-04:** round PF-8 done: CRM-like frame (sidebar, top bar), leads table with a details panel and a bar for ticked leads, one blue accent and Inter, new Find leads, Saved lists, Settings and landing pages, and a demo in five markets (docs/rounds/PF-8-REPORT.md). `npm run verify` (1250 tests) and `npm run e2e` (62, 2 skipped by design) green. Claude Code has never called a lead, email or AI provider.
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
- Customer profile (lib/icp) and first-email drafts (lib/email/draft.ts, checks in draftCheck.ts, template without AI in template.ts). Instruction texts in docs/wording/, both marked approved (profile: second version; email: 14 rules); hashes pinned in tests/aiModel.test.ts and tests/draft.test.ts. Our code puts the industry list into the profile text (lib/icp/instructions.ts).
- Pages: `/` (landing, outside the app frame), `/start` ("Find leads": description, example or "fill it in myself" → editable profile → confirm; searchable industry picker in app/profile/IndustryPicker.tsx, groups in lib/leads/industryGroups.ts; up to 5 industries; the AI proposes at most 3 and code adds those its quote names, lib/icp/ownWords.ts; a warning when one is also "never sell to"), `/results` ("Leads": table, filters, lead panel, bar for ticked leads, Export; shows the US example until there is a list), `/workspace` ("Saved lists"), `/import` (own CSV, read in the browser), `/settings` (webhook address, theme, delete everything), `/privacy`. `/profile` redirects to `/start`. Owner mode: access code in page memory only (app/session.tsx, which also holds the open list).
- Frame: app/Shell.tsx (sidebar; on a phone a drawer), app/TopBar.tsx, app/Drawer.tsx (modal dialog for the phone menu and the lead panel). Table logic: lib/results/table.ts; plain-words reasons: app/results/plainReason.ts.
- Workspace (lib/workspace/store.ts): saved in the browser's storage under keys starting `pipefinch.`; a change to what is kept or sent changes app/privacy/text.ts too.
- Look: tokens and shared classes in app/globals.css, light and dark; Inter via next/font (app/layout.tsx); contrast checked by tests/theme.test.ts.
- Webhook (lib/crm/webhook.ts, docs/CRM-WEBHOOK.md): from the browser, after a confirm step; no email addresses, keys or access code.
- Downloads: a lead with only a full name is split (lib/leads/names.ts) and marked in "Pipefinch name split".
- Documents: README.md, docs/CASE-STUDY.md (DRAFT), docs/LAUNCH-CHECKLIST.md.
- Demo data: five examples in five markets with 8 invented leads each (lib/demo/examples.ts, exampleLeads.ts); a demo search with the user's own profile ranks all 40. The older 20 leads (lib/demo/leads.ts) are for tests. T1 to T5 are in lib/eval/businesses.ts.
- Eval: `npm run eval:icp -- --dry` and `npm run eval:email -- --dry` on saved answers (fixtures/groq). The profile eval asks about T1 to T5 and the held-out H1 to H3 (lib/eval/cases.ts) and counts them apart. Real runs need `ICP_EVAL_GO=yes` / `EMAIL_EVAL_GO=yes` from the owner. `--only <id>` runs one item (a real run: exactly one request). Under the profile table: the two match counts, the field score (checks passed), then one line for why each rule failed (lib/eval/explain.ts).
- A failed AI call explains itself in one line (eval output and server log, lib/ai/failure.ts); the evals add the start of Groq's `failed_generation` when it comes. tests/answerFormat.test.ts guards what the answer formats may hold: no `null`, no unions. "No value" is `"none"` (lib/icp/proposal.ts).

## Not built yet

- A lasting, shared store for the cap counter (it is in memory now).
- Own provider keys on the Settings page, Apollo, email verifier route, sending to HubSpot directly, Gmail drafts, dashboard.
- Company-domain and title-word exclusions on the profile page.

## Next (docs/PLAN.md)

The reviewer writes the next round.

## Waiting for the owner

- The list in docs/rounds/PF-8-REPORT.md, "Left for the owner".
- Still open from docs/rounds/PF-7N-REPORT.md unless done since: confirm the email-text approval, read /privacy, try the webhook, the case study, the launch checklist.
- Approve or change the DRAFT sentences in docs/WORDING.md, the banned phrases (lib/email/draftWords.ts), the industry group names, the other PF-6a words and the PF-6b warning, the rules and word table in docs/RANKING.md, and docs/quality/TEST-BUSINESSES.md.
- Check that the example env file names `AI_DAILY_CALL_CAP` (the builder may not open it), and change its `GROQ_MODEL` comment (docs/rounds/PF-5d-REPORT.md).
- Make sure the access code in `.env.local`, if set, has at least 24 characters.
- Send HubSpot's list of Industry options; until then HubSpot's "Industry" column is almost always empty.
- Look at the first automatic check results (GitHub → Actions).
- Points to settle on the first approved live call: docs/DECISIONS.md, "Unclear in the docs". CSV imports are untested in HubSpot, Pipedrive and Apollo.

## Good to know

- First browser test on a new machine: `npm run e2e:install`.
- Test server uses port 3200, with an invented access code and data and AI off.
- The deny rules refuse any command that names an env file, even to leave it out.
