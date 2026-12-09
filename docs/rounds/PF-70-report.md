# PF-70 report: an approval sheet for the new words

Branch `pf-70-approve-sheet` (made from `pf-68-reviewer-walk`, which holds PF-67 to PF-69; none of them is merged). No network, no AI call, no package installed. GitHub: left to the reviewer.

## Decide before merging

Nothing in the code needs a decision. Two choices of mine the owner may want different:
- **Numbers on the sheet run 1, 2, 3 in the order the sentences stand on it,** so a number is not stable from one run to the next. The copied line is meant to be pasted right away. A tick saved in the browser is kept only if the sentence at that number is the same (it is checked by a short code of the sentence), so a changed list never turns an old tick into a wrong approval.
- **The "Not on the site" list of docs/WORDS-TO-APPROVE.md is not on the sheet** (GitHub-only sentences, written as bullets, not rows). Say if you want them on it.

## How many DRAFT rows, and how to open it

**11 DRAFT rows** (PF-60, PF-61, PF-68) in 4 groups (the Leads page and a lead's panel 7, the privacy page 2, the home page 1, Find leads 1), plus **5 questions** from `private/CASE-STUDY-SITE.md`.

Run `npm run approve-sheet`, then open `/Users/chinmayrameshkashyap/Desktop/pipefinch/private/approve.html` in a browser. No build is needed first.

## What it does

- One file, no outside request (a test looks for links, images, scripts from elsewhere and network calls; I also opened it in a real browser and counted the requests: only the file itself).
- Each sentence stands in a group by page or screen, with where it shows and the round that added it, and the sentence before and after it in grey when docs/WORDING.md has one from the same page. For a few rows there is none (for example the note on Find leads: its neighbours in the records are on other pages), and the sheet shows nothing rather than a wrong neighbour.
- Approve, Change (a box for his own words), "Approve all N on this page", a bar that stays at the bottom: "{a} approved, {c} to change, {r} left", **Copy for the reviewer**, **Start over**.
- Copy gives a line such as `PIPEFINCH approved: 1-40, 42. Change: 41 "new words". Q1: no.` A Change with no words stops the copy and says which number.
- Ticks and answers are kept in the browser's local storage (checked with a reload in a real browser). If the browser cannot store, the page says so.
- Light and dark follow the computer's setting (checked in both, at phone width).
- A row appears only if docs/WORDING.md does not hold its sentence as approved or replaced.

## Tests (tests/approveSheet.test.ts, 25)

Every DRAFT row appears once; numbering runs 1 up in sheet order; no approved or replaced sentence appears; the neighbour sentences come from the same page and skip replaced rows; screen-reader rows have their own group; the file asks for nothing outside itself; light and dark, the bar and the buttons are there; sentences are escaped; an empty list says so; the questions come only from above the marker; the copied line, with the owner's example format, answers, runs of spaces and quotes; what the browser remembers and lets go of. One test, that reads the real `private/CASE-STUDY-SITE.md`, is skipped where that file does not exist (it is not in the repo), so it runs only on the owner's computer.

## Verify

`npm run verify` green: tsc, lint 0 errors, 2,477 tests in 105 files (25 new), build.

## Out of scope

The "Not on the site" bullets; the Terminal messages; a button that writes the approvals into docs/WORDING.md and docs/DECISIONS.md (the reviewer does that from the pasted line); any change to the site repo (read only).

## A failure that would surprise a junior engineer

My first look at the page in a real browser showed an empty box above the bar. The box that holds the copied line is hidden with the `hidden` attribute, but my own style `display:block` on it won over `hidden`, so it showed from the start. The tests passed because they read the file, not the screen. Fixed with a line in the style and a test for it. The lesson: a file test cannot see a style that beats an attribute; open the page.

## Did we solve the right problem?

Yes. The owner approves in a six-minute sitting if the words come to him in one page with a button each, and in this repo the 11 words were spread over a table and five rounds. What the sheet cannot do: make the neighbouring sentences exact (they come from the records, not from the built pages, because this repo's pages need a server to show them). If the owner finds a missing neighbour a problem, the next step is to show the real page beside each sentence, as a picture.
