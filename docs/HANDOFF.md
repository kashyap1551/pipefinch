# Handoff

## START HERE

- **Live:** `main` deploys https://pipefinch.vercel.app. The demo shows 29 of the 33 prepared drafts (Claude Haiku, each read by the reviewer) and the template for the rest. Real leads work for access-code holders, at most 5 a search.
- **Emails: closed.** No more draft runs are planned (PF-44, the reviewer's decision).
- **Case study: public and approved** by the owner (2026-12-08), docs/CASE-STUDY.md.
- **PF-47 and PF-48 are merged** (PR #36, `7570585`) and checked live: one log line per provider call (lib/log/); "This is wrong"; docs/MONITORING.md; /privacy matches.
- **PF-49 is merged** (PR #37, `791d0b5`) and accepted.
- **PF-50 is merged** (PR #38, `af10a8b`): the Product Family look (values from docs/design/, held by tests/tokens.test.ts), the Leads page's headline and number cards (app/results/numbers.ts), the new home page with a picture from demo data (public/home/, `npm run picture:home`; **take it again when the Leads page changes**).
- **PF-51 is merged** (PR #39, `2ea4d66`): no panel around the pages; the fit levels are "Strong", "Medium", "Low" everywhere, the CSV file too (lib/ranking/fitNames.ts; the codes are unchanged); Pipefinch's own tab icon.
- **PF-52 is merged** (PR #40, `c937aa8`): a phone stands on the grey canvas too; fields, dropdowns and toggles have a border that reaches 3 to 1 on it (`field-edge`); 20px around the number cards on a computer; public pictures remade.
- **PF-53 is merged** (PR #41, `c06e553`): the list stands in one card with its heading, filters and note (app/RankedList.tsx); five leads fit at 1280 by 800 after a real search too (e2e/pf53.e2e.ts holds it); GitHub's browser test job may take 25 minutes.
- **PF-54 and PF-55 are merged** (PR #42, `98c3ac9`): the kept search is offered inside the list's card (docs/rounds/PF-54-REPORT.md), and Pipefinch has its own look, "Signal" (docs/design/own-look/): navy hero, sidebar and band; pale blue-grey canvas, blue-tinted cards, blue number card, pills; every person on the home page from the example list by code (app/home/people.ts); colours in app/globals.css, contrast held by tests/depth.test.ts. Report: docs/rounds/PF-55-REPORT.md.
- **PF-56 is merged** (PR #43, `0370c89`): a smoke set on Safari's engine and Firefox (e2e/engines.e2e.ts, its own CI job, `npm run e2e:engines`); the app by keyboard alone (e2e/keyboard.e2e.ts); structure and announcements for screen readers (e2e/screenReader.e2e.ts). A button that disappears hands the keyboard on (app/useFocusNext.ts); a new sticky bar needs `sticky-foot` so that it covers no focused field. Report: docs/rounds/PF-56-REPORT.md.
- **PF-57 is merged** (PR #43): the public pictures were already "Signal" (retaken, unchanged); `private/CASE-STUDY-DRAFT.md` is the public case study plus a new part "The look" and corrected sentences about the browsers tested. Report: docs/rounds/PF-57-REPORT.md.
- **PF-58 is merged** (PR #43): docs/WORDS-TO-APPROVE.md is the owner's one list of the 23 DRAFT sentences on the site (tests/wordsToApprove.test.ts holds it to docs/WORDING.md); after a search or opening a list the keyboard goes to the page's heading. Report: docs/rounds/PF-58-REPORT.md.
- **PF-59, on `pf-59-approved`, not merged:** the owner approved the 23 draft sentences (2026-12-09); nothing on the site is DRAFT. Report: docs/rounds/PF-59-report.md.
- **PF-60, on `pf-60-panel` (holds PF-59), not merged:** every click in the lead panel shows its result (e2e/panel.e2e.ts holds it for all 40 invented leads). A button's result is brought into view with `useShowResult` (app/useFocusNext.ts). The links are "Report a wrong draft" and "Report a wrong lead". Report: docs/rounds/PF-60-report.md.
- **PF-61, on `pf-61-qa-kit` (holds PF-59 and PF-60), not merged:** e2e/deadClicks.e2e.ts presses every control and fails on a click that shows nothing or a control under 40px (`npm run e2e:sweep`; its own GitHub job). A new control that must not be pressed gets `data-qa-skip="reason"`. A route that fails writes a `route_error` line (lib/log/routeError.ts). Report: docs/rounds/PF-61-report.md.
- **PF-62, on `pf-62-readme` (holds PF-61), not merged:** the README is checked sentence by sentence against the code and the live site; its top is what it does, the live link, the demo link (https://pipefinch.vercel.app/start?example=US), a picture, the time to first value. Eleven pictures from e2e/readme.e2e.ts, each under 300 KB (three are JPEG); tests/readmeLinks.test.ts checks links, alt text and size. `private/CASE-STUDY-DRAFT.md` has the new part "Clicks that showed nothing" and, at its top, what the owner must check. The public docs/CASE-STUDY.md still says "Chromium only" until the owner approves the draft. Report: docs/rounds/PF-62-report.md.
- **PF-63, on `pf-63-n8n` (holds PF-61 and PF-62), not merged: the n8n try is done.** "Send to my CRM" was tried with a real n8n Cloud trial and Google Sheets on 2026-12-09: two invented leads sent, two rows arrived (docs/CRM-WEBHOOK.md, "Tried with n8n on 2026-12-09"). The workflow to import is docs/n8n/pipefinch-to-google-sheets.json; tests/n8nWorkflow.test.ts fails on a Google document id, a credential id or a trial address. The trial ends after 14 days; the JSON is what survives. `docs/n8n/pipefinch-send-to-crm-n8n.gif` is deliberately not committed (the owner decides). Report: docs/rounds/PF-63-report.md.
- **PF-64, on `pf-64-live-smoke` (holds PF-61 to PF-63), not merged: `npm run smoke:live`.** Run it before every launch, and after every deploy to Vercel: it opens https://pipefinch.vercel.app in a headless browser (read only; about 4 minutes, it builds a local copy to compare words), checks 9 pages and the core flow at 1440 by 900 and 390 by 844, and prints SHIP, SHIP WITH FIXES or DO NOT SHIP with the evidence (kept in screenshots/pf-64/verdict.txt, with pictures). It is not part of `verify` or GitHub's checks. It lets through one request that is not a read, the demo's search (no code, no key). Port 3350 locally. Report: docs/rounds/PF-64-report.md.
- **PF-65, on `pf-65-readme` (holds PF-61 to PF-64), not merged:** the README is short (about 45 lines, one picture); the long one is docs/DETAILS.md. A test holds it to 120 lines, one picture, working links, and the last line about who built it. Report: docs/rounds/PF-65-report.md.
- **PF-66, on `pf-66-deploy-main-only`, not merged: only `main` deploys on Vercel** (vercel.json; tests/vercelConfig.test.ts). A pull request gets GitHub's checks and no Vercel preview, so the reviewer's count of checks on a pull request is lower than before (no "Vercel" and no "Vercel Preview Comments"). Report: docs/rounds/PF-66-report.md.
- **PF-67, on `pf-67-live-check`, not merged: the live site walked** (smoke:live SHIP, 104 of 104; two clicks and about a second to the first lead at 1280 and at 390). `scripts/live-walk.ts` is the read-only walk (`npx tsx scripts/live-walk.ts`; pictures in `private/live-check/`). Fixed: a preview picture and tags for a pasted link (app/siteMetadata.ts, app/opengraph-image.tsx, app/ogColours.ts; tests/sharing.test.ts) and the Leads filters at 40px. **Listed for the reviewer:** "Suggest my customer profile" is the main button on `/start` and answers "needs the access code" for a visitor without one. Report: docs/rounds/PF-67-report.md.
- **Rule since PF-61:** before every push that touches the interface, follow docs/qa-kit/click-path-audit.md for the pages you changed.
- **Waiting on the owner:** the 4 new sentences of PF-60 and PF-61 (docs/WORDS-TO-APPROVE.md); read `private/CASE-STUDY-DRAFT.md` and approve it (PF-57, PF-62, PF-63: its top lists what to check; look at the two pictures in docs/n8n/); read the new README sentences (DRAFT rows PF-62 in docs/WORDING.md); read the README changes of PF-40 and PF-41; change the access code before it is given to anyone; check the People Data Labs credits on its dashboard.
- **Next:** the reviewer reads and merges the newest branch (each holds the ones before it). Then the owner's approvals, and a try of the live site on a real iPhone, with VoiceOver, and on a computer. **Nothing for the owner to install.**
- **Next suggested step:** 5 to 10 real people try Pipefinch, watching the "This is wrong" messages and the log lines (docs/MONITORING.md; /privacy says Vercel keeps the lines for 1 hour).
- Older state: docs/HANDOFF-HISTORY.md.

## Done

- App scaffold: Next.js 16.5.0, TypeScript strict, Tailwind 4.
- Safety: CLAUDE.md rules, .claude/settings.json rules, `npm run verify`, CI file (runs on GitHub since the PF-1c push; first result not read yet), tests with a cleared environment and blocked network.
- Core: lead record, confirmed profile (may say "any industry"; a buyer may have no role when its levels include owner or cxo), PDL search and Hunter modules, daily caps, kill switches, invented fixtures.
- Ranking with checkable reasons (lib/ranking, docs/RANKING.md). Where a record states no role or level, they may be read from the job title. Since PF-35: levels have an order (a level up to two steps above the highest asked counts), industries have families (lib/leads/industryFamilies.ts), "New in role" orders a fit, and the set of 56 leads in docs/quality/ is scored by tests/rankingSet.test.ts.
- Switches: `DATA_ENABLED`, `AI_ENABLED`, `OWN_KEYS_ENABLED`. The access code needs at least 24 characters (instrumentation.ts). Daily caps include `AI_DAILY_CALL_CAP` (default 20).
- Live data: on the owner's machine with his settings file, and (since PF-40, built, not switched on) on the public deployment for people with the access code, once the owner sets the names of docs/LAUNCH-CHECKLIST.md. The public deployment is demo only until then.
- Routes: `POST /api/search`, `/api/email`, `/api/profile`, `/api/draft`. The shared keys need the access code; each has a cap.
- Customer profile (lib/icp) and first-email drafts (lib/email/draft.ts, checks in draftCheck.ts with word lists in draftWords.ts, among them the approved claims list and the English words not allowed in a German draft, template without AI in template.ts). Instruction texts in docs/wording/, both marked approved (profile: second version; email: 16 rules); hashes pinned in tests/aiModel.test.ts and tests/draft.test.ts. Our code puts the industry list into the profile text (lib/icp/instructions.ts).
- Pages: `/` (landing, outside the app frame), `/start` ("Find leads": description, example or "fill it in myself" → editable profile → confirm; searchable industry picker in app/profile/IndustryPicker.tsx, groups in lib/leads/industryGroups.ts; up to 5 industries; the AI proposes at most 3 and code adds those its quote names, lib/icp/ownWords.ts; a warning when one is also "never sell to"), `/results` ("Leads": table, filters, lead panel, bar for ticked leads, Export; shows the US example until there is a list), `/workspace` ("Saved lists"), `/outreach` ("Outreach": the leads of the saved lists with a status, a next step date and a note; export with those three columns; asks no server for anything), `/import` (own CSV, read in the browser), `/settings` (webhook address, theme, delete everything), `/privacy`, `/plans` (planned prices, nothing sold, sends nothing; words in app/plans/text.ts, linked from the footer and the first page). `/profile` redirects to `/start`. Owner mode: access code in page memory only (app/session.tsx, which also holds the open list).
- Prepared drafts (PF-17): `npm run demo:drafts` (lib/eval/demoDraftsRun.ts) writes accepted AI drafts for the demo leads to lib/demo/preparedDrafts.json; lib/demo/prepared.ts decides what is shown (demo lead, its example's own description, today's checks pass). The browser tests' build swaps in fixtures/demo/preparedDrafts.json (hand-written, next.config.ts). The reviewer's read is docs/quality/demo-drafts-review-2026-12-05.md; tests/demoDraftsReview.test.ts holds the file to it. To check the demo with the real file in a browser: `npx playwright test -c playwright.filled.config.ts` (not part of `npm run e2e`; its screenshots go to e2e/screenshots/pf-18/, not committed).
- Narrow screens (PF-9): the profile on /results folds (app/results/ProfileFold.tsx); below 640px a lead is a compact row (app/RankedList.tsx; app/useMedia.ts). The browser tests measure both (e2e/polish.e2e.ts, e2e/pf53.e2e.ts) and print where the first row starts: on the Mac, since PF-53, 357.5px (example), 373.5px (demo search), 389.5px (real search) and 405.5px (a real search reopened), limit 422; GitHub's Linux wraps text a little more. Their screenshots are in docs/rounds/pf-9/ (`--update-snapshots=all` takes them again). The contact on /privacy is `CONTACT` in app/privacy/text.ts.
- Frame: app/Shell.tsx (sidebar; on a phone a drawer), app/TopBar.tsx, app/Drawer.tsx (modal dialog for the phone menu and the lead panel). Table logic: lib/results/table.ts; plain-words reasons: app/results/plainReason.ts.
- Workspace (lib/workspace/store.ts): saved in the browser's storage under keys starting `pipefinch.`; a change to what is kept or sent changes app/privacy/text.ts too. It also holds the board's marks (lib/workspace/board.ts), by lead; a lead is on the board only after "Add to outreach" (PF-35), and its mark goes when no saved list holds its lead any more. An imported file is a list of its own, named "Imported: {file name}".
- Look: "Signal" (PF-55, docs/design/own-look/) on the structure of PF-50 to PF-53 (no panel around pages; the list in one card). Colours and shared classes in app/globals.css (".navy" for the navy surfaces, ".home-*" for the website), light and dark; Inter via next/font (app/layout.tsx); values checked by tests/tokens.test.ts, contrast by tests/theme.test.ts and tests/depth.test.ts.
- Webhook (lib/crm/webhook.ts, docs/CRM-WEBHOOK.md): from the browser, after a confirm step; no email addresses, keys or access code. https only, except `http://localhost` or `127.0.0.1` from a page that itself runs there (PF-10; app/useOwnComputer.ts). Tried for real on 2026-12-05 with a webhook.site test address; the receiver must accept requests from a web page (CORS). No CRM and no n8n has been tried.
- README.md (approved 2026-12-05) shows eight pictures from docs/img/; to take them again: `npx playwright test e2e/readme.e2e.ts --project=desktop --update-snapshots=all`.
- Downloads: a lead with only a full name is split (lib/leads/names.ts) and marked in "Pipefinch name split". A city the record holds in small letters is written with capitals (`cityName`, lib/leads/display.ts).
- Documents: README.md, docs/CASE-STUDY.md (approved by the owner 2026-12-08), docs/BUSINESS-CASE.md (approved 2026-12-05; tests/businessCase.test.ts holds its numbers), docs/LAUNCH-CHECKLIST.md.
- Demo data: five examples in five markets with 8 invented leads each (lib/demo/examples.ts, exampleLeads.ts); a demo search with the user's own profile ranks all 40. The older 20 leads (lib/demo/leads.ts) are for tests. T1 to T5 are in lib/eval/businesses.ts.
- Eval: `npm run eval:icp -- --dry` and `npm run eval:email -- --dry` on saved answers (fixtures/groq). The profile eval asks about T1 to T5 and the held-out H1 to H3 (lib/eval/cases.ts) and counts them apart. Real runs need `ICP_EVAL_GO=yes` / `EMAIL_EVAL_GO=yes` from the owner. `--only <id>` runs one item (a real run: exactly one request). Under the profile table: the two match counts, the field score (checks passed), then one line for why each rule failed (lib/eval/explain.ts).
- A failed AI call explains itself in one line (eval output and server log, lib/ai/failure.ts); the evals add the start of Groq's `failed_generation` when it comes. tests/answerFormat.test.ts guards what the answer formats may hold: no `null`, no unions. "No value" is `"none"` (lib/icp/proposal.ts).

## Known limits

- **A new ranking of a profile can remove a note without asking.** The board follows the saved list: a lead that the new ranking no longer holds leaves the board with its status, date and note (accepted by the reviewer, PF-28). A profile pushed out by the 20-profile limit takes its marks with it too.

## Not built yet

- A lasting, shared store for the cap counter: **decided against** (2026-12-07), not forgotten. The caps are in memory, per server; the providers' own free-plan limits guard the money. It becomes a need if any plan is ever paid.
- Own provider keys on the Settings page, Apollo, email verifier route, sending to HubSpot directly, Gmail drafts, dashboard.
- Company-domain and title-word exclusions on the profile page.

## Next (docs/PLAN.md)

The reviewer writes the next round. After PF-40 nothing is left to build for the launch; what remains is the owner's steps, the reviewer's read of new prepared drafts, and the items of "What I would do next, with a budget" in the case study.

## Before 10 December

The open owner steps before 10 December (docs/LAUNCH-CHECKLIST.md, "The owner's steps, one at a time"):

- **Rotate the access code** (left for now, the owner's decision of 2026-12-05; it is needed before the code is given to anyone).
- **If real leads for code holders are to be on at launch:** the settings on Vercel with the reviewer, then the first real check. If not, the public site is the demo, as today.
- **Read the README changes** of PF-40 and PF-41 (docs/rounds/PF-40-REPORT.md).

The n8n try of "Send to my CRM" is closed (PF-31): the owner chose a real test without n8n, and it passed. The n8n steps in docs/CRM-WEBHOOK.md stay unapproved by the owner: read by the reviewer, not by the owner, and not tried against a running n8n.

## Waiting for the owner

None of these is a step that has to happen before 10 December.

- The GitHub token, renewed on 2026-12-05, runs for about 90 days from then (early March 2027).
- In the example env file (the builder may not open it): check that it names `AI_DAILY_CALL_CAP`. The model comment of PF-9 part F is done (c6c06bb).
- Make sure the access code in `.env.local`, if set, has at least 24 characters.
- Send HubSpot's list of Industry options; until then HubSpot's "Industry" column is almost always empty.
- Points to settle on the first approved live call: docs/DECISIONS.md, "Unclear in the docs". CSV imports are untested in HubSpot, Pipedrive and Apollo.

## Good to know

- First browser test on a new machine: `npm run e2e:install`.
- Test server uses port 3200, with an invented access code and data and AI off.
- The deny rules refuse any command that names an env file, even to leave it out.
