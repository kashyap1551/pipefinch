# Morning

**Summary of the night (16 December).** Nothing was merged and nothing paid was run.

**Done, on branch `overnight-1216`:**
- **PF-86:** walked the demo like a first-time seller; 16 issues found, the top 5 fixed.
- **PF-87:** the CSV files checked against HubSpot's and Pipedrive's import pages; two real faults fixed.
- **PF-88:** the meaning check is built but **off and never run on a real model**.
- **PF-89:** every number in four documents traced; four were wrong and are fixed.
- **PF-90:** the user test kit is in `private/`.
- **PF-91:** the checks ran several times, all green (3,154 code tests, 448 browser tests, 0 failed). Every page passes the accessibility scan. No dead README link.

**What did not work:** I could not open the pull request (no `gh` on this computer). Three code tests timed out once while other programs loaded the machine; they pass alone, so the time limit was raised.

**What you must do:**
1. Open the pull request: https://github.com/kashyap1551/pipefinch/compare/main...overnight-1216?expand=1 (text in `docs/OVERNIGHT-PR.md`). Do not merge before you have read the steps below.
2. Do the 5-minute CSV import test (PF-87).
3. ~~Run `npm run pf88`~~ **Done on 16 December 2026: all three bars passed (19 of 20, no false "supports", 1 true pair rejected). The check is still OFF on the live site; to turn it on, follow "PF-95: turn the meaning check on" below, only if you want it.**
4. Read and approve the user test kit and recruit five sellers (PF-90).
5. Read the words the reviewer approved for you on 16 December (the last section of `docs/WORDS-TO-APPROVE.md`) and say which to change.

---

## PF-97: try the new email draft on the 8 invented leads (about 10 minutes; under 1 cent; your go)

What it is for: the draft now opens with a reason the research found on the company's website, greets by first name and is shorter. The code can count some of that; whether the email is *better* only you can say. This writes new drafts for the 8 invented leads of the US example and puts each beside the old one, in a mixed order, so that you rate them without knowing which is which.

1. **See the cost first (free):** `npm run pf97`. It prints the 8 leads with the reason each will get, the model, the price and its source, the estimate (about US$0.0035; worst case US$0.018) and the cap (**US$0.20**). It makes no call.
2. **Run it for real (your go):** `PF97_GO=yes npm run pf97`. It uses your own OpenRouter key from `.env.local` and stops before the spend passes US$0.20. It writes to `private/pf97/` only (not in git) and does **not** change the demo's drafts.
3. **Rate before you look at the key:** open `private/pf97/SHEET-to-rate.md`, and for each of the 8 leads write which email you would rather send (1, 2 or neither), whether it uses what the research found, and anything untrue in it. Only then open `private/pf97/KEY.md`.
4. **The bars:** by code, at least 7 of 8 pass the checks, 7 of 8 greet by first name and are under 90 words, 7 of 8 use the reason (the last lines of the run print them); by you, the new email preferred in at least 6 of 8 and nothing untrue. Tell the reviewer the lines and your marks. A later round then moves the drafts you like into the demo.
5. The instruction text is a DRAFT (docs/wording/EMAIL-INSTRUCTIONS.md); it is already what a code holder's AI draft uses, so say in chat whether to keep it.


# Steps for you (details; the summary above links here)

## PF-87: the 5-minute import test in a free HubSpot and a free Pipedrive account

What it is for: the tests prove the file is well formed and follows what the two help pages say. The pages are silent on a few things (a byte order mark, Pipedrive's header names, what happens to a leading apostrophe). Only a real import can settle them. The leads in the files are **invented** (the demo's), so the contacts you create are fake: delete them at the end.

1. Open https://pipefinch.vercel.app/start?example=US (or the app on your computer), press "Confirm profile and find leads", then **Export**, then **HubSpot**. Press **Export** and **Pipedrive** too. Two files land in Downloads: `pipefinch-hubspot.csv` and `pipefinch-pipedrive.csv`. Note the line under the headline: it says how many leads are in the file, and how many have no email address.
2. **HubSpot** (free account): Contacts, **Import**, "Start an import", "File from computer", "One file", "One object", object **Contacts**, upload `pipefinch-hubspot.csv`. On the mapping page look for and write down:
   - Did **First name, Last name, Email, Job title, LinkedIn URL, Company name** map by themselves? (Yes or no for each.)
   - Do the columns starting "Pipefinch" show as unmapped? (They should; choose "Don't import column".)
   - Does the first column read **First name** (not "ï»¿First name" or other odd letters at the front)? That settles the byte order mark.
   - Does HubSpot warn that rows have no email? (It should, for every demo lead: they have none yet.) Write what it says and how many rows it will import.
   - Finish the import. Open one contact with an umlaut in the name or company, if there is one, and check it reads right.
3. **HubSpot, companies**: do the same with object **Companies**; you need the columns **Company name** and **Company domain name**. Write down whether the domain came through as `name.example.com` and whether Industry stayed empty.
4. **Pipedrive** (free account): Settings, **Import data**, "From a spreadsheet", upload `pipefinch-pipedrive.csv`. On the mapping page write down which of **Person - Name, Person - First name, Person - Last name, Person - Email, Organization - Name, Organization - Website, Organization - Industry** Pipedrive mapped by itself (the pages do not say). Finish the import; check that people are linked to their organizations.
5. **Delete** the invented contacts, companies and people you made (select all from the import, delete).
6. Tell the reviewer: for each CRM, (a) what mapped by itself, (b) rows imported and rows skipped, with the CRM's reason, (c) anything odd. The report docs/rounds/PF-87-report.md has the list of what the pages say, so the reviewer can see what the test was meant to settle.

## PF-95: turn the meaning check on (optional; about 3 minutes; nothing to pay)

**Where things stand.** You ran the 20 pairs on 16 December 2026 (US$0.0011): 19 of 20 right, no false "supports", one true pair (S10) rejected; all bars passed (docs/rounds/PF-88-report.md). That is 20 pairs written by hand and one run, so it says "worth trying", not "accurate". **The check is off on the live site and stays off until you do the steps below.** Nothing in the code or the repository turns it on.

**What it does when on.** After the research of a company, one more call (Claude Haiku 5.5, about a tenth of a cent) reads each reason and fact with its quote. A "no" takes that line out and adds to "left out by the checks"; a "yes" changes nothing; if the call fails or the daily cap is reached, the research is shown as it was. It only runs when live research runs, so with the demo or an off AI switch nothing changes. It uses the same key as the research (your Anthropic key if `AI_PROVIDER` is `anthropic`, otherwise your OpenRouter key) and counts against the daily AI cap.

**Steps (you do them; type the value yourself):**
1. Open vercel.com, then the Pipefinch project, then **Settings**, then **Environment Variables**.
2. Press **Add**. Name: `MEANING_CHECK_ENABLED`. Value: `true`, exactly, in lower case, no spaces, no quotes. Tick **Production** only. Press **Save**.
3. A new setting reaches the site only in a new deployment: open **Deployments**, find the latest Production one, open its **⋯** menu, press **Redeploy**, and confirm.
4. Check: on the live site, with your access code, research one company you know. The result should still show its reasons; "left out by the checks" may be one higher than before. If anything looks wrong, do the steps below.

**To turn it off again:** in the same list, delete `MEANING_CHECK_ENABLED` (or change its value to anything but `true`), then **Redeploy**. Off is the default.

**Tell the reviewer** what you saw on step 4, so a round can record the first live use.

## PF-88: the meaning check (about 2 minutes, costs under 1 cent) — done on 16 December 2026, see above

Nothing is turned on. The check is off, and the 20 test pairs have not been run on a real model.

1. **See the cost first (free):** in the Terminal, in the project folder, run `npm run pf88`. It prints the pairs, the model, the price and the estimated cost (about US$0.001; worst case US$0.006) and makes no call.
2. **Run it for real (your go):** `PF88_GO=yes npm run pf88`. It uses your own OpenRouter key from `.env.local` (you do not paste it anywhere) and **stops before the spend passes US$0.05**. It writes what the model said to `private/pf88/result.json`.
3. **Read the last lines.** The bar: at least 18 of 20 right, no pair that does not support judged "supports", at most 2 true pairs rejected. Tell the reviewer the lines, and which pairs missed.
4. **(Written before the run.) Do not turn the check on in the app yet.** The setting is `MEANING_CHECK_ENABLED=true`; it needs the instruction text docs/wording/MEANING-INSTRUCTIONS.md approved (the reviewer approved it on 16 December 2026, PF-93) and the run above to pass: 18 of 20 or better and no false "supports".

## PF-90: the user test kit (about 20 minutes to read, then you recruit)

Three files in `private/` (not in git): `USER-TEST-SCRIPT.md`, `USER-TEST-RECRUITING.md`, `USER-TEST-RESULTS-SHEET.md`.

1. Read the three files. Tell the reviewer in chat what to change, or "approved"; then a round can move them into docs/.
2. Ask six or seven people you know who sell for a small company. One person at a time, with the message in the recruiting file. Whether to give a thank-you is your call.
3. Book 30 minutes each. Have a stopwatch, the results sheet, and the demo address `https://pipefinch.vercel.app/start?example=US`.
4. Before the first session, write on the sheet your guess of the minutes from "lead opened" to "email I would send".
