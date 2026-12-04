# Handoff

## START HERE

- **Branch:** `pf-9-launch-polish` (made from `main` at 2ad1f55). Pushed on 2026-12-04. Not merged; see docs/rounds/PF-9-REPORT.md.
- **GitHub:** https://github.com/kashyap1551/pipefinch.git, **public**. PR #7 (PF-8) is merged into `main`, which is live as the demo at https://pipefinch.vercel.app. **Launch target: 10 December 2026.**
- **State on 2026-12-04:** round PF-9 done except part F: the Leads page starts higher, compact rows on a phone, short names for saved lists, no link for invented LinkedIn addresses, a contact on /privacy, the case study rewritten (docs/rounds/PF-9-REPORT.md). `npm run verify` (1260 tests) and `npm run e2e` (84, 4 skipped by design) green. Claude Code has never called a lead, email or AI provider.
- **Last measured runs (owner; console output not in the repo):** email, 2026-12-04 19:4x Berlin time: 4 of 4 accepted by the checks (request `262b5e03ef`); the German drafts still need a human edit. Profile, after PF-6b (date not recorded): T1 to T5 3 of 5, held-out 3 of 3, 46 of 48 checks (request `4aee38700a`); target 4 of 5 not reached, accepted by the owner.
- **Next:** the owner's list below, then the reviewer's next round. Never tune the instructions to H1 to H3. Rounds are run with `/next-round`.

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
- Narrow screens (PF-9): the profile on /results folds (app/results/ProfileFold.tsx); below 640px a lead is a compact row (app/RankedList.tsx; app/useMedia.ts). The browser tests measure both (e2e/polish.e2e.ts), whose screenshots are in docs/rounds/pf-9/ (`--update-snapshots` takes them again). The contact on /privacy is `CONTACT` in app/privacy/text.ts.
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

- Merge `pf-9-launch-polish` (pull request), then the open boxes in docs/LAUNCH-CHECKLIST.md: a real phone, light theme, owner mode with a wrong code, the CSV download.
- In the example env file (the builder may not open it): add `# Optional. Empty means openai/gpt-oss-120b.` above `GROQ_MODEL=` (PF-9 part F), and check that it names `AI_DAILY_CALL_CAP`.
- Approve or change the one DRAFT sentence, "LinkedIn: invented, no link", and the rules and word table in docs/RANKING.md.
- Read docs/CASE-STUDY.md and add the part about the problem. Try the webhook.
- Make sure the access code in `.env.local`, if set, has at least 24 characters.
- Send HubSpot's list of Industry options; until then HubSpot's "Industry" column is almost always empty.
- Look at the first automatic check results (GitHub → Actions).
- Points to settle on the first approved live call: docs/DECISIONS.md, "Unclear in the docs". CSV imports are untested in HubSpot, Pipedrive and Apollo.

## Good to know

- First browser test on a new machine: `npm run e2e:install`.
- Test server uses port 3200, with an invented access code and data and AI off.
- The deny rules refuse any command that names an env file, even to leave it out.
