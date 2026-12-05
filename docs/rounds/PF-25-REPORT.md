# PF-25 report: the business side, and the ranking rules approved

2026-12-05. Branch `pf-25-business`, made from `main` at 0e312d6 (merge of pull request #18). Not merged. No AI or provider call. No instruction text or hash changed.

## Results

- `npm run verify`: green (type check, lint 0 errors and 0 warnings, 1767 tests passed, none skipped, in 65 files, build).
- `npm run e2e`: green, 103 passed and 5 skipped by design (108 in all). The Plans page: words, links, no request, no accessibility violation of any weight, desktop and phone, light and dark.
- Commits: 40eeca1 (A), 396cb4d (B), and the commit that holds this report (C and the records).

## What was done

- **A.** docs/RANKING.md and the comment in lib/ranking/titleRules.ts lost their DRAFT markers. docs/WORDING.md held no entry for them. No rule changed.
- **B.** /plans (app/plans), linked from the footer ("Plans") and from the first page under "View on GitHub" ("Planned prices"). All its words and both labels are DRAFT in docs/WORDING.md.
- **C.** docs/BUSINESS-CASE.md (DRAFT, under 900 words), one line in README.md under a new heading "The business side", and one line at the end of the case study's "What is left".

## The Plans page, checked against the code

Changed, because the page may promise nothing the code does not have:

1. Free: "export to CSV for HubSpot, Pipedrive or Apollo" is **untrue** for Apollo. The code writes two files, HubSpot and Pipedrive. The page says "Export to CSV for HubSpot or Pipedrive".
2. Pro: "an AI first email for any lead" is **not true as it stood**. A draft our checks reject is not shown; a template takes its place. The page says "An AI first email for any lead, checked by code; if a draft fails the check, you get a template instead".

## For you to decide

1. **"Send to my CRM" is not Pro-only.** It works in the free demo today. It posts to your own webhook, sends no email addresses, and has only met a stand-in in the tests (your n8n try is open). Proposal: move it to Free, or keep it in Pro knowing the demo gives it away.
2. **"Saved lists" is not Pro-only.** The free demo saves lists in the browser, and owner mode saves them the same way: no account, nothing on a server. Proposal: move it to Free.
3. **Built, never run:** "Live lead search" and "Email lookup" are in the code, but no live use through the app is on record. The lead database's free plan gives no contact data. A lookup needs a first name, a last name and a company web address, and may find nothing.
4. **Also true of Pro, and not on the page:** an AI draft needs a business description of 20 to 2,000 characters, and AI calls have a daily limit (20 by default). There are no user accounts, so "per user" has nothing behind it yet.
5. **The price comparison is closer than "under $49" sounds.** Hunter billed yearly is $34, and €29 is in euros. The business case says so.
6. **The business case's figures.** The competitors' prices and the AI price are the reviewer's; I did not open those pages. One Hunter lookup is counted at the reviewer's Starter price, because the project's records held only the free plan. A profile proposal and a paid People Data Labs record are "not measured". Without the lead search there is no real margin. The assumptions behind the estimate (150 leads, 100 lookups, 100 drafts, €1 as $1, 20 users on one Hunter plan) and the four targets are mine: change what you would not say.
7. **The README's first picture** (docs/img/first-page.png) was taken before the two new links. To take the pictures again: `npx playwright test e2e/readme.e2e.ts --project=desktop --update-snapshots=all`. Not done: the round did not ask.

## Screenshots for the reviewer (not committed)

e2e/screenshots/pf-25/: plans-desktop-light.png, plans-desktop-dark.png, plans-phone-light.png, plans-phone-dark.png, and first-page-… in the same four.

## Noticed

docs/rounds/PF-26.md was in the folder, untracked, though the round expected only PF-25.md. It was not opened, changed or committed.

## Left for the owner

- The final look at the drafts above.
- Merge `pf-25-business` once its checks are green (the reviewer, on your go). The README's link to /plans works only after that.
- The rest of "Waiting for the owner" in docs/HANDOFF.md.
