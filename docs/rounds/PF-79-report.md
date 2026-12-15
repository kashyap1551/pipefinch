# PF-79 report: every page checked

Branch `pf-79-quality` (from `main`, with PF-78's three notes cherry-picked). Pushed, not merged. No paid call and no AI call by the app.

## What was checked

`e2e/pf79.e2e.ts` runs the accessibility scan (axe) on **43 screens and states**, each in light and dark, on a computer (1280 wide) and a phone (390 wide): 172 scans in all. It also checks that nothing scrolls sideways. It covers:

- the 10 pages as they first load (home, Find leads, Leads, Saved lists, Outreach, Import, Settings, Privacy, Plans, the "not found" page);
- the states behind a click: no match in the industry picker, the form with fields missing, the access-code box open, a refused search, no profile suggestion, filters that hide every lead, the export choices, a lead's panel (closed record, open record, address, draft, company research, both report forms), a rejected draft;
- Import: an empty file, no name column, no company column, a file too large, no readable lead, skipped rows with no profile, no address and no research, research with no reason and no brief;
- Saved lists (one list, renaming, the question before deleting), a ticked lead, Outreach (with a lead, its details), Settings (each refused webhook address, the question before deleting everything, after deleting), and both with the browser's storage blocked;
- the new page for a crash.

The answers a server would give (used-up credits, a refused draft, a site that forbids reading) are made in the browser. Nothing leaves this computer; every person and company is invented.

## Result

- **Accessibility: no finding at all**, serious or moderate or minor, in any of the 172 scans. Nothing needed fixing.
- **Pictures** of every state are in `e2e/screenshots/pf-79/` (git-ignored). I looked at several, among them a rejected draft on a phone in dark and the crash page on a phone in light.

## Empty and error states

I listed every sentence a visitor can meet when something is empty or fails (the test holds more than 100 cases). Many told what had happened and not what to do. Each now ends with a next step, mostly as a second sentence (for the skipped rows of an import: "Fix these rows in your file and choose it again to include them.").

- `tests/nextStep.test.ts` holds it: each such sentence must contain a next step. Two are exempt on purpose: "Using your own key is switched off here" (no screen sends a key of one's own) and the rejected draft's message, whose next step the panel adds under it.
- Two sentences told the visitor to "check the key in your settings". Settings has no key. They now say what the visitor can do instead.
- 53 sentences are **DRAFT** in docs/WORDS-TO-APPROVE.md (where each shows, and PF-79). Old rows in docs/WORDING.md are marked REPLACED.

## Found and fixed

1. **A page that breaks showed only Next's English line.** There is now `app/error.tsx`: a heading, one sentence and a "Try again" button, inside the app's frame. The browser test makes the Leads page fail while it is drawn, and checks that "Try again" brings it back. A failure of the outer frame itself still shows Next's default.
2. **The longer "This could not be saved…" sentence went out of view** in a lead's panel on a computer (found by the existing test e2e/panel.e2e.ts, not by axe). Fixed: the sentence is brought into view when it appears (app/results/AddToOutreach.tsx).

## Dropped

The crash page was to have its own tab title ("Pipefinch — something went wrong"). In the browser the page's own title stayed (a second `<title>` and a direct change both lost), so it is out. The sentence is removed from the code and the word lists. The tab keeps the broken page's name.

## Click-path audit (docs/qa-kit/click-path-audit.md)

Controls changed: "Try again" (new): it asks the page to draw itself again, and the test sees the page come back. The message after "Add to outreach": the audit's pattern 7 (out of view), fixed as above. Everything else this round is text.

## Checks

- `npm run verify`: tsc OK, lint 0 errors, 117 files and 2,847 tests passed, build OK.
- `npm run e2e` (27.8 minutes): 399 passed, 23 skipped, **1 failed** (the one in item 2 above). After the fix, e2e/panel.e2e.ts passed again (26 of 26, computer and phone). The full run was not repeated for that one change.

Left uncommitted, not from this round: the pictures and `verdict.txt` in `screenshots/pf-64/` (the live check overwrote them), and the GIF in `docs/n8n/`.

## For Chinmay

- Read the 53 DRAFT sentences (docs/WORDS-TO-APPROVE.md) and say which to change.
- Confirm the choices marked "builder's overnight choice" in docs/DECISIONS.md: the second sentences, the crash page, no custom tab title.
