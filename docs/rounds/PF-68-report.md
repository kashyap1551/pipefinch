# PF-68 report: what the reviewer found walking the live site

Branch `pf-68-reviewer-walk`, from `pf-67-live-check` (PF-67 is not merged, so this branch holds it). GitHub: left to the reviewer. No AI call, no paid call, no package installed, no network except git.

PF-67 had fixed none of the six points, so none was skipped.

## Decide before merging

1. **The five new sentences and two changed ones are DRAFT** (docs/WORDS-TO-APPROVE.md, now 11 waiting): the short answer in "Why this fit" (four sentences), "The reasons, one by one", the note on Find leads (now names Groq as "Groq (the AI service Pipefinch uses)"), and "Open the demo".
2. **Finding 3, the invented names: your choice and the owner's** (three options below). Nothing was changed.
3. **Two job titles still name a country** ("Finance Director, India", "Head of Operations, Austria"): the AI drafts you read quote them. Fixing them needs the two drafts redone, which needs an AI run (closed since PF-44). Your call.
4. **The live smoke test (`npm run smoke:live`) will fail on the live site until this is deployed**: it now opens "The reasons, one by one" before it reads the first reason. Run it after the merge, not before.
5. The README's and docs/DETAILS.md's picture files were retaken (the Leads table and the panel changed). Look at `docs/img/lead-panel.jpg` once.

## Findings

### 1. Raw database words on screen: fixed

- **Before:** `transportation/trucking/railroad`, `operations (from job title)`, `director`, in the profile summary, the form, the picker, the table, the filters, the panel and the reasons; the table broke these names after a slash.
- **After:** "Transportation, trucking and railroad", "Operations (from job title)", "Director". One function per kind: `industryName` (lib/leads/display.ts), `departmentName` and `levelName` (the words the profile form already used). Used in app/ProfileSummary.tsx, app/profile/ProfileForm.tsx and ProfileBuilder.tsx (picker, chips, the clash warning), app/RankedList.tsx (cells and filter), app/LeadCard.tsx, app/results/plainReason.ts (reasons and notes), lib/workspace/store.ts (the automatic name of a saved list: "Transportation, trucking and… +1 · United States", "Any industry · Germany +1") and, through the same functions, the home page's cards. The stored values are unchanged; search, ranking, sorting and the CSV use them as before.
- **On purpose raw:** "Show the record" (the field and its value as the record holds them, where a reason is checked) and a value that is not on our lists, in "cannot be judged from “…”".
- **Test:** tests/industryName.test.ts (new, 5 tests, all 147 industries: no slash, a capital, no two alike). tests/plainReason.test.ts (new "what a reason shows" cases). Expectations that held the old lower-case wording were changed to the new display wording (tests/plainReason.test.ts, tests/workspace.test.ts, tests/industryClash.test.ts, e2e/industries.e2e.ts, e2e/pf49.e2e.ts, e2e/polish.e2e.ts): the change is the point of the finding.
- **Side effect, fixed:** the longer industry text made the Name column narrower, so two job titles wrapped and the fifth row ended at 802.5px (limit 800). The Name column has `lg:min-w-40` now: the fifth row ends at 774.5px at 1280 by 800 (more room than before). On a phone the Saved lists table became 38px wider than its box with the longer name; the name cell may break anywhere now, and the table fits (356px in 356px).

### 2. A job title that holds a country: fixed for three leads of five

- **Before:** "Operations Director, United States" (Morgan Test), and the same pattern in four other markets.
- **After:** Morgan Test "Operations Director", Ellis Example "Operations Manager", Karin Sample "Head of Operations". Their fit is unchanged (the headquarters country decides it, not the title).
- **Not changed:** Vikram Sample ("Finance Director, India") and Paula Beispiel ("Head of Operations, Austria"): the reviewer-read prepared drafts open with "As Finance Director, India at …" and "Als Head of Operations, Austria …" (lib/demo/preparedDrafts.json), and a draft's listed facts must equal the record. A recruiter who opens those two drafts will read the odd title. See decision 3.
- **Test:** tests/exampleLeads.test.ts, a new test (no title names a country, except those two), which failed before the change. The old test that wanted a country in each title now wants it only where a draft quotes it. The recorded run of 2026-12-05 is still checked against the titles it saw (tests/helpersRun.ts, `TITLES_OF_THE_RUN`); without that, the 33 reviewer-read drafts' tests broke.

### 3. The demo's invented names read as test data: not changed; options for the owner

Names today: people "Taylor Example", "Morgan Test", "Casey Demo"; companies "Example Logistics LLC", "Test Cartage Co.", "Demo Haulage Corp.". All 40 leads, 5 markets.

| Option | What it is | What it costs | What it gives a recruiter |
| - | - | - | - |
| **A. Keep** | Names stay. | Nothing. | The demo says at once that it is invented, so nobody takes a made-up person for a real one. It reads as unfinished, as you saw. |
| **B. Realistic invented names**, "invented" kept everywhere | For example "Dana Whitfield" at "Northgate Freight". The labels stay (the "Demo data" badge, "Invented leads", "LinkedIn: invented", example web addresses). | Large. 40 people and 40 companies; the 33 prepared drafts say them in their text ("Hello Morgan Test", "at Demo Haulage Corp."), so they must be redone with the AI (closed since PF-44, needs an explicit go and the reviewer's read again); many tests pin names (rankings, bands, drafts), and all pictures are retaken. A realistic name may also match a real person or company (rule 3, "no real personal data"). | The most natural demo. The highest chance of a real-looking name that is someone's. |
| **C. A mix** | People keep a marker surname ("Taylor Example"); companies get plain invented names without "Test", "Demo", "Example" ("Northgate Freight"), or the other way round. | Medium. Only companies change: still 40 names and the drafts that name them (a draft run), and the tests that pin company names, and the pictures. No real person's name is invented. | Half of the "unfinished" signal is gone. A person called "Example" remains. |

My view: A for the launch (the drafts and the reviewer's reads are the expensive part), and C only after a draft run is allowed again.

### 4. The privacy line came before the question: fixed

- **Before:** the note sat above "What does your business sell, and to whom?". In the page's order it was last (it had no CSS `order`, the other blocks had 1 to 4), so it was first on screen and last for a screen reader.
- **After:** the question, the box and its count, then the note, then the industries and the buttons; the same on screen and in the reading order. The note: "Sends your text to Pipefinch's server, and to Groq (the AI service Pipefinch uses) if AI is on. Leave out names and contact details." (DRAFT; Groq is named once; the suggest button still points to it with `aria-describedby`.)
- **Test:** tests/findLeadsNote.test.ts (new, 4 tests; the order test failed before).

### 5. The picture of the app on the home page looked clickable: fixed

- **Before:** a screenshot in a laptop frame, with a visible "Export", filters and rows that did nothing when pressed (click-path pattern 9).
- **After:** the picture opens the demo (`/start?example=US`, as "Try the demo" does). A white label "Open the demo" stands on it, as a link; its click area is the whole picture (a stretched link), with a pointer cursor. I made the label the link, not the whole picture, because the keyboard test needs a focus ring it can see in full, and a picture taller than the screen cannot show one. The ring is navy, because the page's own ring on the navy scope is white and did not show on the light picture. The hover does not move the label (a translate would shrink the click area under the pointer).
- **Test:** tests/homePreview.test.ts (new, 4 tests); e2e/screenReader.e2e.ts (the page's shape has the link); e2e/keyboard.e2e.ts (the ring, which failed twice on the way and led to the design above).

### 6. "Why this fit" repeated itself: fixed

- **Before:** five lines, each "… matches: …".
- **After:** one short answer: "Matches your profile on industry, company size, country, buyer role and buyer level." Where points differ, it goes on: "Does not match on company size." / "The record does not say: buyer level." / "Cannot be judged from the record: industry." Any-industry and any-role stay as their own approved sentences. "New in role: …" is its own visible line. The five reasons one by one are folded under "The reasons, one by one" (same list name, "Why this fit", inside the fold), then "Show the record" as before. The fold brings its lines into view and gives them the keyboard (the same behaviour as "Show the record", PF-60).
- **Test:** tests/plainReason.test.ts (6 new tests on `whySummary`, which failed before); e2e/profile.e2e.ts, e2e/home.e2e.ts, e2e/readme.e2e.ts and smoke/live.smoke.ts open the fold before they read a reason.

## Pictures

`public/home/leads.png` and `leads-phone.png` (the home page's picture) and the nine pictures of `docs/img/` that show the Leads page, the panel or the start page were retaken with the commands in docs/HANDOFF.md. All stay under 300 KB (the README test holds it), except `public/home/leads.png`, which is 708 KB as before (it is not a README picture).

## Checks

- `npm run verify`: exit 0. tsc OK; lint 0 errors, 0 warnings; 104 test files, 2,452 tests passed; build OK.
- `npm run e2e`: exit 0. 351 passed, 22 skipped by design (the same counts as before). The first run found 24 failures: the display wording in six tests (changed on purpose), the fifth row at 802px, the Saved lists table on a phone, the screen-reader shape of the home page, and the focus ring of "Open the demo"; each is fixed above.
- Not run: `npm run smoke:live` (it needs the deploy first; decision 4).
- GitHub: left to the reviewer.

## Out of scope

- Redoing the two drafts that quote a title with a country, and any change to the invented names (decisions 2 and 3).
- The wording of the home page's lead cards ("Buyer role matches: Director of Operations (from job title)"): they use the same reasons and are unchanged in shape.
- The industry picker's search matches the provider's value ("trucking"), as before; typing "transportation, trucking" finds nothing.
- Dark-mode and phone pictures of the home page's laptop were not looked at one by one; the tests measure them.

## A failure that would surprise a junior engineer

A fix to the *wording* of two job titles broke 33 draft tests that have nothing to do with titles: the drafts were written, and read by the reviewer, against the leads as they were, and a draft's listed facts must equal today's record. The recorded run is a historical document and cannot be re-asked for free. The test now holds the three old titles by name, as what the run saw. Also: on the home page a plain `translate` on hover made the link the box that its own overlay was measured against, so the click area would have shrunk under the pointer and the hover would have flickered; a test holds the rule.

## Did we solve the right problem?

For these six, yes: what the reviewer saw is no longer on the screen. The wider problem is that a recruiter's first read is the demo's data, and finding 3 is the one that remains: the words are better, the names are still "Example", "Test" and "Demo". It is a content decision with a price, not a code fix, and I left it to the owner. The two drafts with a country in the title are the next thing a careful reader will find.
