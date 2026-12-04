# PF-7N — Night round (the owner is asleep; work for up to 7 hours)

The owner started this before bed (2026-12-04). Nobody can answer a question or a permission prompt until morning. The reviewer (Claude in chat) may append notes at the end of this file during the night.

## Night rules (they come on top of CLAUDE.md; CLAUDE.md still wins)
1. **Never wait for a person.** If a step would need a permission prompt or an answer (for example `git push`, `rm`, `sed`, a web page outside the allow list, a question), skip that step, write it in docs/rounds/PF-7N-PROGRESS.md under "Left for the owner", and go on with the next part.
2. **No push.** Commit only. The owner pushes in the morning.
3. **No real network call** to any provider (Groq, PDL, Hunter, Apollo, HubSpot, n8n). Tests run offline with mocks.
4. **After each part:** `npm run verify` green, then commit "PF-7N <part>: …", then add 2 to 4 plain lines to docs/rounds/PF-7N-PROGRESS.md (what was done, test counts, anything left), then **re-read the section "Reviewer notes" at the end of this file** and follow any new note before the next part.
5. Run `npm run e2e` at the end of parts C and D and at the very end.
6. All new user-facing words are DRAFT (docs/WORDING.md). No legal or compliance claims anywhere (no "GDPR compliant", no "secure", no "certified").
7. Do the parts in order. If a part goes badly wrong, revert only your own uncommitted edits to it by editing files back (no `git reset --hard`, no `git checkout -- .`), note it, and go on.
8. When all parts are done, or after about 7 hours, write the report and stop.

## Before you start
- PF-6c should be finished. `git switch pf-6c-email` (or stay on it), then `git switch -c pf-7n-night`.
- Print one status line. Create docs/rounds/PF-7N-PROGRESS.md with a "Done" list and a "Left for the owner" list.

## A. Privacy page (/privacy)
Plain facts, short sentences, from the code as it is (read it; do not guess):
- What the public demo does: invented data only, no AI, no lead search, nothing sent anywhere.
- In owner mode (on the owner's computer): what is sent to Groq (the description; for drafts the lead's work facts), to People Data Labs (the search filters), to Hunter (name and company domain); and that keys never reach the browser.
- What is kept: only in this browser (see part B), nothing on a server; how to delete it.
- Who runs it: "a personal portfolio project by Chinmay Ramesh Kashyap" (DRAFT), and no contact address yet (left for the owner).
- A link to it in the footer of every page. Tests for the link and that the page names each service the code calls.

## B. Workspace (saved in this browser only)
- A small store over localStorage (every read and write in try/catch; the app works when storage is blocked) that keeps: confirmed profiles, the last ranked lead list per profile (leads, reasons, scores), email drafts, and a log of exports (date, format, count). Never store an access code or a key (test).
- A page /workspace: saved profiles (open, rename, delete), their lead lists, drafts, export log. Empty state that points to the start.
- "Delete everything" with a confirm step; clears only Pipefinch's own keys (test).
- The results and draft screens save to the workspace (a quiet "Saved in this browser" note, DRAFT).
- Works in demo mode. Unit tests for the store; browser tests for save → reload → still there → delete everything.

## C. Look and feel, and a landing page
- One set of colour and spacing tokens in app/globals.css; light and dark (follow the system, plus a Light/Dark/System switch in the top bar; the saved choice is set before first paint by a tiny head script, so there is no flash). WCAG AA contrast for every text and edge pair (test or a checked table in the report).
- A top bar on every page: name, Start, Workspace, Privacy, theme switch. One row on a phone.
- A landing page at `/`: one-line promise (DRAFT: "Know who to sell to this week, and why."), three steps (describe your business → check the customer profile → ranked leads with a reason each, and a first email), a "Try the demo" button that opens the tool with an example, a short honest note that the demo uses invented data, and the footer. The tool itself moves to a route such as /start; keep every existing test passing (update routes in tests only where the move requires it, and say which).
- Cards, chips and buttons in one consistent style; focus rings visible; no layout shift.
- Screenshots (desktop and phone, light and dark) of landing, profile, results, draft, workspace, privacy under e2e/screenshots/pf-7n/.

## D. Send to a CRM by webhook
- In results, "Send to my CRM" (DRAFT) next to the CSV download: the user pastes a webhook URL (for example an n8n or a HubSpot workflow webhook) once; it is kept in this browser only.
- On send: POST the chosen leads as JSON (one documented shape: person names, title, company, domain, country, LinkedIn link, the reason lines, the draft subject and body if any, and "source: pipefinch"), from the browser, only after a confirm step that shows how many leads and the URL's host.
- Only https URLs; refuse anything else; a clear message on failure. Never send keys or the access code.
- docs/CRM-WEBHOOK.md: the JSON shape with an invented example, and how a person would connect it in n8n (in plain words; no live setup, no outside web pages needed).
- Unit tests with a mocked fetch (the network guard stays on); a browser test with a mocked route.

## E. Names in downloads
- If a lead has a full name but no first or last name, split it for the CSV (first word = first name, the rest = last name) and say so in a code comment and DECISIONS. Tests (one-word names, names with "van", "de").

## F. Demo-only by default (for hosting)
- With no environment variables at all, the app must run as the public demo: AI off, data off, owner mode can't unlock (no access code set), no error pages. A test that builds the settings from an empty environment and checks each switch.
- docs/LAUNCH-CHECKLIST.md: what to set (nothing) and never set (keys) on the public host; the owner's to-dos before sharing the link (rotate the access code, renew the GitHub token before 15 Dec, approve DRAFT words, read the privacy page); what to check on the live URL.

## G. README and case study draft
- README.md: what Pipefinch is, a short "how it works", run it locally (`npm install`, `npm run dev`, demo without keys), tests (`npm run verify`, `npm run e2e`), the folders, and "public demo uses invented data". No secrets, no personal data.
- docs/CASE-STUDY.md (DRAFT for the owner): the honest story from the repo's own records (DECISIONS, round reports): the problem; Day 0 (Apollo refused, PDL + Hunter); why AI does only two jobs; the profile-builder evals in order (0 of 5 → 1 of 5 → 2 of 5 → 2 of 5 + 2 of 3 → 3 of 5 + 3 of 3, 46 of 48 checks), each with its cause and fix; the strict-mode lesson; the switch to gpt-oss-120b; held-out tests against over-tuning; the email check findings; what is not done yet. Numbers only from the records; say where a number comes from.

## H. Finish
- `npm run verify` and `npm run e2e` green.
- Report → docs/rounds/PF-7N-REPORT.md: each part (done, partly, skipped and why), test counts, the DRAFT words, the "Left for the owner" list, and the one command the owner runs in the morning to push: `git push -u origin pf-7n-night`.
- Commit the report. Do not push. Stop.

## Reviewer notes
(The reviewer appends dated notes here during the night. Read this section after every part.)

- 2026-12-04 04:25 (reviewer): PF-6c is done and pushed (pf-6c-email, 9a34568); start from there. The owner approved the email instruction text in chat: rules 1 to 12 on 2026-12-03 (answer "approve email text as is") and rules 13 and 14 on 2026-12-04. If your permissions allow it, record both approvals in docs/WORDING.md and DECISIONS.md and set the title line to "(approved by the owner, 2026-12-04)"; if a check refuses the edit, skip it and list it under "Left for the owner" (night rule 1).
- 2026-12-04 04:30 (reviewer), IMPORTANT, applies to every part: a `python3` script just stopped the night on a permission prompt. From now on: change files ONLY with the Edit and Write tools (several small Edits are fine), never with python3, node -e, sed or a shell redirect. Read and search ONLY with the Read, Grep and Glob tools, never cat, head, tail, grep or find in Bash. Use Bash ONLY for these allow-listed commands: `npm run verify`, `npm run e2e`, `npm test`, `npx vitest ...`, `npx playwright test ...`, `npx tsc --noEmit`, `npx eslint ...`, `git status`, `git diff`, `git log`, `git show`, `git add ...`, `git commit ...`, `git switch ...`, `git rev-parse ...`, `ls`, `wc`, `pwd`. Chain them only with `&&`. Anything else would stop the night: skip it and note it under "Left for the owner".
