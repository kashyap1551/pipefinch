# PF-36 report

Branch `pf-36-emails`, from `main` after PR #24. No AI call, no provider call, no paid service, no network call outside the local test server. `npm run e2e` green: 127 passed, 5 skipped as before. Pushed, not merged.

**One thing about the check, first.** `.claude/settings.json` had uncommitted edits before this round started (it allows `git push`, denies `sed -i`, allows `cat`/`head`/`tail`). They make 5 tests in `tests/claudeGuards.test.ts` fail on this machine, because those tests pin the committed file ("ask before any push"). I did not touch that file or those tests. So `npm run verify` is not green on this machine, for that reason only. I ran tsc (clean), lint (0 errors, 0 warnings), the build, and all unit tests on a copy of the tree with the committed settings file: **72 files, 2007 tests, all passed**. The commits do not contain `.claude/settings.json`. If the edits are meant to stay, the five tests need your say; if not, restore the file.

## Parts done

A, B, C and D, nothing cut.

- **A.** PF-35's sentences marked APPROVED in docs/WORDING.md with one dated line in DECISIONS, and the `noAiLine` edit made. "Mechanical or industrial engineering" is now in "machinery and automation" ("banking" stays with "financial services"). The empty profile card with AI off says "Choose an example, or fill it in yourself." "Add to outreach" is on the Saved lists page. "Show the record" names `person.jobTitle` once.
- **B.** docs/quality/EMAIL-2-PLAN.md: what changes, the five cases, the four bars, and the BEFORE score. It was committed (f683b14) before any check was wired in.
- **C.** The start in role as one fact; rules 17 to 19; two new checks; the sign-off name; the template; the eval's fifth case and three saved answers.
- **D.** The outreach board remembers the kind of draft last copied; one line counts replies by kind.

## The BEFORE numbers (no AI; docs/quality/EMAIL-2-PLAN.md, section 4)

Of the 33 kept prepared drafts, all 33 passed today's checks (the checks as they were). The new checks would refuse:

| New check | Refuses | Which |
| - | - | - |
| Filler openings | 12 | "reaching out": Alex Sample, Astrid Test, Avery Test, Drew Sample, Erik Demo, Jamie Sample, Karin Sample, Morgan Test, Riya Sample, Rohan Test, Sofia Test, Vikram Sample. "aligns with the responsibilities": Alex Sample too |
| The targeting sentence | 4 | Max Muster (de), Lena Beispiel (de), Frankie Sample (en), Riley Example (en) |
| Either | 16 | no draft is in both |

The four saved answers in fixtures/groq: none is refused by a new check. The same 16 are what the code now refuses (tests/demoDraftsReview.test.ts, part E, pins each draft and its reasons).

## The prepared drafts that now fall back to the template

**16 of 33.** The demo shows 17 as before.

- US: Alex Sample, Morgan Test, Jamie Sample, Riley Example, Drew Sample, Avery Test (only Taylor Example is still shown)
- UK: Frankie Sample (5 of 6 still shown)
- IN: Riya Sample, Vikram Sample, Rohan Test (only Anika Sample is still shown)
- SE: Astrid Test, Karin Sample, Sofia Test, Erik Demo (only Lars Exempel is still shown)
- DE: Max Muster and Lena Beispiel, German only (English 7 of 7 still shown; German 2 of 4)

Shown now per example: US 1, UK 5, IN 1, SE 1, DE 7 English and 2 German (was 7, 6, 4, 5, 7 and 4). I did not run `npm run demo:drafts`.

## Every changed assertion

None was loosened to make code pass; each pinned something this round changes on purpose.

1. `tests/ranking.test.ts` (2): with "mechanical or industrial engineering" in the machinery family, Paul Beispielmann meets 3 points (was 2) and Tilda Example 1 (was 0). Their fits do not change. The test that pins Tilda now says 1.
2. `tests/board.test.ts` (1): the `boardEmpty` sentence is listed as APPROVED by the reviewer (was: DRAFT).
3. `tests/draftClaims.test.ts` (1): the owner's run of 2026-12-05, bakery-de: the draft said "Es richtet sich an unabhängige Bäckereien wie Ihre". It was accepted on the run day; the new check refuses it, for that reason alone (expected list was empty).
4. `tests/draft.test.ts` (4): the two instruction hashes (file `b937630c80` to `2a10a53789`, sent `bc1431f8bf` to `674da7041d`); "rules 15 and 16 … as the last rules" no longer the last, so it is now "right after rule 14" and a new test pins rules 17 to 19 as the last; the title line says DRAFT and not "approved"; the German template for "Sample Freight Inc." ends "… tätig." (was "… tätig sind.").
5. `tests/draftCheck.test.ts` (4): the template tests. The first line is now "You work as … at …" / "Sie sind als … bei … tätig." (was "I am writing to you because …" / "ich schreibe Ihnen, weil …"), and the "passes our own checks for every invented lead" test judges the template against the lead as a draft request carries it (a lead new in role has its start as a fact).
6. `tests/emailEval.test.ts` (4): the pinned request hash is for five drafts, `e5e5a2e609` (was `7b874ff92b` for four); "4 of 4 as expected" is "7 of 7"; 7 drafts printed (was 4); four waits between five calls (was three between four).
7. `tests/demoDraftsReview.test.ts` (4) and `tests/preparedDrafts.test.ts` (1): the tests about the run of 2026-12-05 judge it by the checks as they stood (a helper, `beforePf36`, in tests/helpers.ts takes the two new checks' reasons out), so that what the reviewer read stays what it was; "keeps only drafts that pass today's checks" is "… the checks of PF-18". The new checks' effect on the 33 is pinned apart (part E). The recorded request hashes can no longer equal today's request, so that test says they differ (the request changed). The count shown per example is the new one (above).
8. `tests/privacy.test.ts` (1): the list of fields the AI is given has `person.startedInRole`, and the page says so in its own sentence.
9. `e2e/profile.e2e.ts` (1): with AI off, the empty card says the new sentence. `e2e/workspace.e2e.ts` (1): the first cell of a saved list's row is now its tick box, so the lead count is the second cell.

New tests: tests/draftFiller.test.ts (29), tests/draftHook.test.ts (49), additions in board, rankingRules, titleRules, draftCheck, emailEval; e2e/pf36.e2e.ts (4 tests on desktop and phone, with the accessibility scan).

**Break checks (removing each new check turns tests red):** filler phrases out of the banned list: 18 tests fail. Targeting check not called: 15. Targeting words emptied: 21. Size bounds never match: 7. "Start in role must be listed" removed: 2. Each file was restored and the tests pass again.

## Every new sentence (all DRAFT unless marked; all in docs/WORDING.md)

- Approved by the reviewer, PF-36: "Choose an example, or fill it in yourself." (empty profile card, AI off).
- Template, both languages (replaces "why", "as", "at", "end"): "You started as {title} at {company} in {month}." / "You started at {company} in {month}." / "You work as {title} at {company}." / "You work at {company}." and "Sie sind seit {month} als {title} bei {company} tätig." / "Sie sind seit {month} bei {company} tätig." / "Sie sind als {title} bei {company} tätig." / "Sie sind bei {company} tätig." The two without a job title are mine; the round file gave the other two for each language.
- Settings: "Email sign-off"; "Your name for the sign-off"; "Put on its own line under the closing phrase of every draft, and in place of “[Your name]” in a template."; "Save name"; "Remove name"; "Name saved in this browser."; "Name removed from this browser."
- Privacy page: "Your sign-off name is kept in this browser and is never sent to our server." (the round file's line); "For a person who started in their role in the last three months, Groq also receives the month and year of the start." (mine: it is a date that now reaches the AI); "For a lead on the board, the kind of draft you last copied (AI draft, prepared draft or template) is kept there too, to count replies by kind. It is never sent, and not in the CSV file." (mine, for part D).
- Outreach: "Replied: {replied} of {emailed} emailed. AI drafts: {aiReplied} of {aiEmailed}. Templates: {templateReplied} of {templateEmailed}."
- Reasons our checks give: "It tells the person whom you sell to"; "It names the month the person started in the role, but does not list it among the facts it used."
- The two phrase lists (12 filler phrases; 9 words that say whom the seller sells to) and the size rule, in WORDING.md under the reasons.
- Instruction text rules 17 to 19: exactly as written in the round file.

## The hashes

- Instruction text: **file `2a10a53789`, what is sent `674da7041d`** (was `b937630c80` and `bc1431f8bf`). The file's title line says DRAFT: **the owner has to approve rules 17 to 19; nothing was run with them.**
- **The eval's request hash for the five drafts, `openai/gpt-oss-120b`: `e5e5a2e609`** (it is the first line of `npm run eval:email -- --dry` and of a real run).
- `npm run eval:email -- --dry`: 7 of 7 saved answers judged as expected (the four old ones, a good cold-chain answer that opens with "You started as Head of Operations at Frostline Sample Cold Chain Ltd in October 2026.", a filler opening, and a targeting sentence).

## The owner's commands

1. `npm run eval:email -- --dry`, then `EMAIL_EVAL_GO=yes npm run eval:email` (5 drafts, Groq's free plan). Check that the first line shows `e5e5a2e609`. Send the output to the reviewer; the reviewer reads the 5 drafts against the four bars of the plan. A real run needs `AI_ENABLED=true` as before. Approve (or change) rules 17 to 19 first.
2. Later, only after the reviewer has read the 5 drafts: `npm run demo:drafts`. Its new drafts are read by the reviewer before any is kept; until then the tests fail if the file holds a draft nobody read.

## Things to know

- **Part A4: what I took "selected rows" to mean.** The Saved lists page has no lead rows, only saved lists and saved drafts. So each saved list has a tick box; with one or more ticked, a bar shows "{n} selected" and the same "Add to outreach" / "On the outreach board" component and "Added to the outreach board: {count}." The leads of the ticked lists go on the board, each once. If you meant the saved drafts, say so: it is a small change.
- **The targeting check is stricter than asked in one place.** It also refuses a draft that names the lead's own company size next to a word for people ("mit 201-500 Mitarbeitenden"), because that is a bound of the profile too. That refuses Lena Beispiel (de) and Frankie Sample (en) of the 33. A "bound" includes the round number just below a band's lowest ("200" for 201–500), because the model rounded 201 to 200 in the sentence you found.
- **A date now reaches the AI**, for a lead who is new in role only: the month and year of the start, in a field of its own with a fixed format (a month name and a year). The privacy page says so.
- **The new case's seller is T2 Lagerlicht** (the plan says why): it fits the lead's industry, size and role, but its description names Germany, Austria and Switzerland and the lead is in the UK. T5 fits in kind but asks for companies of 1,001 and more.
- **A saved draft keeps the sign-off name it was signed with**; changing the name in Settings later does not change old drafts.
- **"Delete everything" does remove the sign-off name** (it is under a `pipefinch.` key), but the approved question before it does not name it. I did not change an approved sentence.
- **The sign-off only goes on in the browser.** A saved draft shown on the Saved lists page and on the Leads page is the signed text.
- **The prepared drafts' recorded request hashes** are those of the request of 2026-12-05. They no longer equal today's request; the drafts stay and are shown only where today's checks pass.
- **A limit of the "start in role" check.** It looks for "October 2026" or "Oktober 2026". A draft that writes the start as "10/2026" or "since October" (no year) is not seen as using it, so it need not list it in `factsUsed`.

## Questions

1. Is the Saved lists reading (tick a list, add all its leads) the one you meant?
2. Should the approved "Delete everything" question name the sign-off name?
3. Should the check that refuses the lead's own size next to a word for people stay, or only the profile's bounds that are not the lead's own?

## Last runs

- tsc clean; lint 0 errors, 0 warnings; build green; unit tests 72 files, 2007 passed (on the copy with the committed settings file; on this machine's settings file the 5 claudeGuards tests fail, as said at the top).
- `npm run e2e`: the first full run had 2 failures (the cell index in e2e/workspace.e2e.ts, fixed). The last full run, after the fix: **127 passed, 5 skipped** (as before). Screenshots are in `e2e/screenshots/pf-36/` (settings, German draft, saved lists, outreach; light, dark, phone), not committed.
