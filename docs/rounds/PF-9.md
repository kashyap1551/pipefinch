# PF-9 — Launch polish: the Leads page on a phone, a contact on /privacy, an honest case study

PR #7 (PF-8) is merged into main (2ad1f55) and main is live as the demo at https://pipefinch.vercel.app. The reviewer went through "What to check on the live address" (docs/LAUNCH-CHECKLIST.md) on a computer on 2026-12-04; results in J below. Launch target: 10 December 2026.

No real AI call, no provider call. The instruction texts, request hashes and the test businesses (T1 to T5, H1 to H3) stay exactly as they are.

## Before you start
- `git switch main` and `git pull --ff-only`, then `git switch -c pf-9-launch-polish`.
- Print one status line. Change files only with the Edit and Write tools; Bash only for the allow-listed commands.

## A. Leads page: the table starts higher, above all on a phone
PF-8 saw it: on /results the demo notice, "How fit is decided", "Owner mode" and the confirmed profile sit above the table; on a phone the table starts about a screen down.
- Keep the demo notice word for word, on one line on a computer.
- Put "Your confirmed profile" (or "Example profile") as a one-line summary that opens on click (a disclosure button that says open or closed), closed by default on a phone, open on a computer.
- "How fit is decided" and "Owner mode" stay disclosures, but on one row with the profile summary on a computer, and stacked small on a phone.
- Measure it: at 390 x 844 the first lead row starts in the upper half of the screen (its top below 422px is a fail); at 1280 x 800 the first five rows are visible without scrolling.

## B. Lead rows on a phone
- Below 640px the table shows each lead as a compact row: checkbox · name and fit badge on the first line · job title and company on the second line · country on the third. Industry and size are in the details panel only. Row click still opens the panel; the sort and the filters still work.
- Measure it: at 390px a row is at most 76px tall and nothing scrolls sideways. Keep the table semantics a screen reader needs (the rows stay rows of the table, or use a list with the same names; the accessibility scan stays at 0).

## C. Shorter automatic names for saved lists
- The automatic name becomes: the first industry, "+N" for the others, " · ", the first country, "+N" for the others; at most 48 characters, cut with "…". Example: "transportation/trucking/railroad +1 · United States". The full profile stays visible where the list is opened. Rename stays as it is. Lists saved before keep their name.

## D. The LinkedIn link of a demo lead
- In the demo the link points to linkedin.example.com, which does not load. For a demo lead show plain text instead of a link: "LinkedIn: invented, no link" (DRAFT). Real leads keep the real link.

## E. A contact on /privacy (the owner's decision, 2026-12-04)
- In app/privacy/text.ts replace "There is no contact address yet." with "Contact: chinmay@chinmaykashyap.com" (approved by the owner, 2026-12-04; mark it approved in docs/WORDING.md). Show the address as a mailto link. The line with his full name stays.
- Update the privacy tests that pin this text. Update docs/LAUNCH-CHECKLIST.md: the to-do about the contact address is done.

## F. .env.example
- Above `GROQ_MODEL=` add the comment line: `# Optional. Empty means openai/gpt-oss-120b.`

## G. docs/CASE-STUDY.md for the product as it is now
- Rewrite it for the current screens (sidebar, leads table, details panel, Saved lists, Settings, the five markets). Use two or three existing screenshots from the browser tests (light), linked, not copied.
- The profile builder, measured: record the owner's own run after PF-6b, as the owner pasted it to the reviewer: T1 to T5 3 of 5, held-out H1 to H3 3 of 3, field checks 46 of 48, all-eight request hash 4aee38700a (T1 alone 6d156bc977), model openai/gpt-oss-120b; the owner accepted it and moved on (use the date of his acceptance entry in docs/DECISIONS.md if there is one). Say plainly that its console output was not saved in the repository, and that the 4-of-5 target was not reached.
- The email drafts, measured: see K (the reviewer fills it in before you start). If K says "not run", say "not re-measured since rules 13 and 14".
- "What is not done yet": a public demo now exists (pipefinch.vercel.app, no settings, invented data). Keep the rest true: no live search or email lookup through the app recorded, no CSV test-import into a CRM, no real n8n try.
- Keep the tone: honest, mistakes and changed decisions shown, no claims beyond the records. It stays "DRAFT for the owner".

## H. Words and checks
- Every new sentence is DRAFT and goes on docs/WORDING.md. No other word changes than the one fix in L.
- `npm run verify` and the browser tests must pass. New browser tests for A, B, C, D and E (with the measurements above), light and dark.
- Screenshots of /results at 390 x 844 and 1280 x 800, light and dark, in `docs/rounds/pf-9/`.

## I. Finish
- Write `docs/rounds/PF-9-REPORT.md` (what changed, tests before and after, new DRAFT words, what was not checked), update docs/HANDOFF.md and docs/DECISIONS.md. Commit and push `pf-9-launch-polish`. Do not merge.

## L. The owner approves the words (2026-12-04)
The owner (in chat, 2026-12-04): every DRAFT sentence in docs/WORDING.md is approved as it is, with one change, which is approved too:
- "{point}: cannot be judged from: {value}" becomes "{point}: cannot be judged from “{value}”" (one colon, the value in curly quotes). Change the code, the WORDING.md row and the tests that pin it.
Then mark every row that was DRAFT before this round APPROVED (2026-12-04) in docs/WORDING.md, including the documents named as DRAFT there (docs/CRM-WEBHOOK.md, the banned phrases list, the test businesses file) and the three DRAFT rows under "AI instruction texts". Add one dated line to docs/DECISIONS.md. Do this as the FIRST commit of the round. The new sentences of this round (A to E) stay DRAFT; E is approved as written.

## J. The reviewer's live check (2026-12-04, computer, dark theme)
Record these ticks in docs/LAUNCH-CHECKLIST.md as done by the reviewer, with the date:
- First page: promise, small table of invented leads, "Try the demo" opens "Find leads" with the United States example. OK.
- "Confirm profile and find leads": 8 invented leads, sidebar shows "Demo data". OK.
- Own description and "Suggest my customer profile": "AI is switched off. Try one of the examples." No error page. OK.
- Lead panel: "Find email" says "Invented demo result. No lookup was made."; "Draft first email" says "Template made by code from the record's fields. No AI was used. AI is switched off." OK.
- Every sidebar page opens without an error; "Saved lists" showed the list and the draft; "Delete everything" in Settings emptied it. OK.
- Address starts with https://. OK.
- NOT done by the reviewer: Owner mode with a wrong code, ticking two leads and opening the exported CSV (a download), the light theme, and a real phone. These stay open for the owner.

## K. Email drafts, measured (filled in by the reviewer)
The owner's run on 2026-12-04, 19:4x Berlin time, on his Mac (`AI_ENABLED=true EMAIL_EVAL_GO=yes npm run eval:email`), pasted to the reviewer; the console output was not saved in the repository:
- Request hash 262b5e03ef, model openai/gpt-oss-120b, 4 drafts: warehouse-en, warehouse-de, bakery-de, bakery-en all accepted by our checks: **4 of 4** (the run before rules 13 and 14: 1 of 4).
- The reviewer read the four drafts. Our checks do not judge quality, and the reading found:
  - warehouse-de uses "retrofitet", an English verb with a German ending, although rule 14 asks for a German word where a common one exists ("rüstet ... nach").
  - Both bakery subjects are all lower case ("tablet-kassensystem für ihre bäckerei", "tablet till app for your bakery"). In German, a lower-case "ihre" reads as "her/their", not the formal "Ihre".
  - bakery-de reads stiff ("im Lebensmittel- und Getränkesektor tätig", "als Geschäftsführer mit operativem Fokus").
  - Both English drafts read naturally; the job titles are used exactly as given (rule 13).
- Write this into the case study as measured, with the reading. Do not change the instruction texts or the checks in this round; note "a check for subject case and the formal Ihre/Ihnen" as a possible next step in "What is not done yet".
