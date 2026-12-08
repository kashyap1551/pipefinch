# PF-48 report — The privacy page catches up, and "This is wrong" says which list

Branch `pf-47-after-launch` (PR #36). Pushed, not merged. No AI call, no provider call, no package installed, no `.env*` file read.

## Decide before merging
The three approved sentences are on `/privacy` word for word. Reading the page against the code, no older sentence became untrue because of PF-47. Two of the **new** sentences do not quite match the code. I did not change them.

**1. "This is wrong".** The page says: "If you press 'This is wrong', your email app opens a message to us with what you chose and wrote. Nothing is sent unless you send it."
- Pressing "This is wrong" opens a small form on the page. The email app opens only at "Open in my email app".
- The message also holds the lead's place in the list, the kind of list and the reason codes.
- I recommend fixing it. Proposed (DRAFT): "Under 'This is wrong', the button 'Open in my email app' opens a message to us with what you chose and wrote, the lead's place in the list, the kind of list and short codes for its reasons. Nothing is sent unless you send it."

**2. The log line.** The page says: "For each call to an outside service, the server writes one line to its log: which service, whether it worked, how long it took, and how many tokens or records. …"
- The line also holds which part of the site asked, the AI model, a status number, a cost estimate and a short fingerprint of Pipefinch's own instructions.
- None of these is personal, and "holds no name, company, …" is true.
- Proposed, if the list should be complete (DRAFT): add "It also holds which part of the site asked, the AI model, a status number, a cost estimate and a short fingerprint of Pipefinch's own instructions."

## What changed
**`/privacy`**

| Sentence | Where it stands |
| - | - |
| "For each call to an outside service, … or network address." (two sentences, one paragraph) | "What is kept", right after "If an AI call fails, …" |
| "Our host, Vercel, keeps these lines for 1 hour." | "What is kept", right after the paragraph above |
| "If you press 'This is wrong', … unless you send it." | "Email", right after "Pipefinch never sends emails. …" |

The round speaks of a "words baseline". I found no file of that name. I took it to mean the page's text and its list in docs/WORDING.md; both changed only by these sentences. In WORDING.md, the two PF-47 proposals are marked as replaced.

**"This is wrong"** has a new line after the position:

| Where the visitor is | "List:" says |
| - | - |
| The example list, or a demo search of an example | the example's name |
| A real search | a search you ran |
| "Saved lists", or a saved list opened on the leads page | a saved list |
| The demo leads ranked by the visitor's own profile, or a loaded file | not known |

The last row is my choice: the round names no words for these two.

## New wording (DRAFT)
"List" · "a search you ran" · "a saved list"

## Checks
- `npm run verify`: exit 0. tsc OK; lint 0 errors, 2 warnings; 83 test files, 2284 passed; build OK.
- `npm run e2e`: exit 0, 145 passed, 9 skipped.
- Break check: with the description put into the "List:" line, the test for the typed word turned red. Restored; all pass.
- The message now has five lines, so the expected messages in the PF-47 tests gained the new one.

## The 4D lines
- **Measured:** 4 new tests and 1 new browser test; the real-search browser test (stubbed, no real call) now checks the line too. The link was checked as text; no real email app was opened.
- **Cut and why:** words for the two "not known" cases (not in the round); any change to the approved sentences (the round says word for word).
- **Left for Deploy:** the two points above; the reviewer's merge of PR #36; one real call by the owner, then the reviewer reads Vercel's logs within the hour.

## Closing
- **Out of scope:** the link on "Outreach", alerts, keeping logs longer than an hour.
- **A failure that would surprise a junior engineer:** the tests check that every privacy sentence is shown and listed, not that it is true. All checks are green with point 1 on the page.
- **Did we solve the right problem?** Mostly. A complaint about an untouched example can now be looked up: example, position, codes. It cannot if the visitor changed the profile first, and a real or saved list still depends on what the note says.

## PF-48b
The two points under "Decide before merging" are closed. The owner approved both corrected sentences; they are on `/privacy` word for word.

| Sentence | Where it stands |
| - | - |
| "Under 'This is wrong', the button 'Open in my email app' … Nothing is sent unless you send it." | "Email", in place of "If you press 'This is wrong', …" |
| "It also holds which part of the site asked, … Pipefinch's own instructions." | "What is kept", its own paragraph, between "… access code or network address." and "Our host, Vercel, …" |

Checks:
- `npm run verify`: exit 0. tsc OK; lint 0 errors, 2 warnings; 83 test files, 2284 passed; build OK.
- `npm run e2e`: exit 0, 145 passed, 9 skipped.
