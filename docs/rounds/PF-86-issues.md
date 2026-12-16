# PF-86: what a seller's walk found

16 December 2026. Branch `pf-86-walk`. The walk is `scripts/pf86-walk.ts`: the production build, demo data only (data and AI off), a real browser, **four passes** (computer 1280x800 and phone 390x844, each light and dark), **23 steps** each, so 92 pictures in `screenshots/pf-86/` (named `NN-step-size-look.jpg`; the number below is the step). The machine's measures (sideways scroll, touch sizes, smallest text, axe) are in `screenshots/pf-86/measures.json`.

**The walk:** first page → Find leads, plainly → "Try the demo" (example filled in) → the same page as a server with AI on would show it (steps 4 to 6: the answer to "Suggest my customer profile" is made in the browser, so nothing is paid and nothing leaves) → confirm → leads → one lead's panel → research → email in English and in German → pick leads → Export menu → download → Saved lists → Outreach → Import CSV → Settings → Plans → Privacy → a page that does not exist.

**Scale:** severity is Nielsen's 0 to 4 (1 cosmetic, 2 minor, 3 major, 4 blocks the task). Nothing blocked the task. The ten heuristics: 1 visibility of system status, 2 match with the real world, 3 user control and freedom, 4 consistency and standards, 5 error prevention, 6 recognition rather than recall, 7 flexibility and efficiency, 8 aesthetic and minimalist design, 9 help with errors, 10 help and documentation.

**Judged by the builder, an AI, looking at the pictures; not a person's test.** A first-time seller was imagined, not recruited.

**After the fixes** the walk was taken again for the steps they touch, light only, computer and phone: `screenshots/pf-86-after/` (steps 01, 02, 03, 12 and 16). axe found nothing in those 10 scans either.

## What was fine

- axe found nothing in 92 scans; no page scrolls sideways in any pass; no request left for another host; no console error on a real page.
- Light and dark both read well; nothing was lost in dark.
- 3 (user control) and 9 (errors) held where they were met: the panel closes, picks clear, lists can be renamed and deleted, and the page that does not exist says where to go. **No error state was reached on the walk's path** (the PF-79 round covers those), so heuristic 9 is judged on that one page only.

## The issues (16)

| # | Issue | Heuristic | Sev | Pictures | Status |
| - | - | - | - | - | - |
| 1 | Pressing HubSpot or Pipedrive downloads a file and the page says nothing. On a phone the file goes to a folder out of sight. The log is only in Saved lists. | 1 status | **3** | 15, 16 (all four) | **Fixed** |
| 2 | On a phone, "Try the demo" opens a form of five fields and the profile to check stands about 1,000 px lower; the sticky "Confirm" bar already covers its top, so the seller can confirm a profile never read. Nothing visible says a profile is ready (only a screen reader hears it). | 1 status, 6 recognition | **3** | 03, 07 (phone) | **Fixed** |
| 3 | The first page promises "Describe your business" and the first step reads like it, but on the demo AI is off: there is no describing. The seller learns it only on the next page. | 2 real world, 10 help | **3** | 01, 02 | **Fixed** |
| 4 | With AI off, the big text box under "What does your business sell, and to whom?" takes typing that nothing reads; the one blue button on that page is "Fill it in myself" and the working path (an example) is a plain drop-down. | 5 prevention, 2 real world | **3** | 02 (all four) | **Fixed** (the box now says so; the button is left) |
| 5 | The research ("hiring two account executives", "opened a second terminal") is not used by the first email, which says nothing of it. A seller who just read the reasons gets a generic mail. Known: docs/HANDOFF.md (PF-80) says "The email draft does not use the research"; the draft request carries the lead and the description only (lib/email/draftRequest.ts). | 2 real world, 7 efficiency | **3** | 11, 12 | Open: needs a feature (the draft would have to take the research) |
| 6 | The English draft ends "Best regards" with no name, and the setting that signs it ("Email sign-off") is in Settings; nothing on the draft says so. A seller copies an unsigned mail. | 5 prevention, 6 recognition | 2 | 12, 13, 20 | **Fixed** |
| 7 | Under "Never sell to these industries", the profile says "not enough information" in italics, which reads like a fault. It means the text does not name any. | 2 real world, 9 errors | 2 | 03 (all four) | Open |
| 8 | On a phone, with leads picked, the bar of actions covers about a third of the screen (5 buttons, a note) and the list behind it. | 8 minimalist | 2 | 15, 16 (phone) | Open |
| 9 | Two ways to export that read differently: the top menu ("Selected leads: 8", HubSpot / Pipedrive) and the bar ("8 selected", "HubSpot" menu, "Export CSV"). | 4 consistency | 2 | 15 | Open |
| 10 | In a lead's panel "Company research" stands under the draft and "Add to outreach"; a seller who wants to research first has to scroll past them. | 6 recognition, 7 efficiency | 2 | 09, 11 | Open |
| 11 | Two fit measures: "Strong fit" at the top of the panel and "Fit score: 10 out of 10" in the research. They are different things (the second adds why-now points) and nothing says so. | 4 consistency | 2 | 09, 11 | Open |
| 12 | The leads list shows a fit label only; the reason is one click away per lead (on a phone the industry and size columns are hidden too). | 6 recognition | 2 | 08 | Open |
| 13 | On "Find leads" on a phone with nothing chosen, "Choose an example, or fill it in yourself." stands below the whole form, far from the choice it explains. | 1 status | 2 | 02 (phone) | Open |
| 14 | Phone controls are 40 to 42 px high (menu, theme, Export, filters, "Access code" 32 px); computer row boxes are 16 px and lead names 20 px high; "What is sent?" is 15 px high. All pass the 24 px minimum of WCAG 2.2 AA; none reaches 44 px. | 7 efficiency | 1 | measures.json | Open |
| 15 | Small things: Outreach, empty, shows a blue "Export" with nothing to export; Import CSV has the browser's own file box; "On the outreach board" is unexplained; the "Fit" arrow points up while Strong is on top; text is 11 px inside the first page's picture. | 4 consistency, 8 minimalist | 1 | 18, 19, 08, 01 | Open |
| 16 | The German draft is a template with a bracket to fill ("[Ergänzen Sie einen Satz …]") while the English one is a finished AI draft. The page says why ("Template made by code … AI is switched off"). | 4 consistency | 1 | 12, 13 | Open: by design |

**Not an issue, looked at and left:** the saved list's short machine name ("Transportation, trucking and… +1 · United States") is deliberate (a test of e2e/polish.e2e.ts holds it: "a saved list gets a short name") and can be renamed, so it is not listed above.

## The top five, and why these

Chosen by severity first (3, then 2), then by how many screens or sizes it touches, then by "needs no new feature" (no new page, no new data, no new provider call; a sentence, a link or a line of status). Issue 5 is severity 3 but needs a feature, so it is left for the owner.

1. **Issue 1**, the export that says nothing (sev 3, every pass).
2. **Issue 2**, the profile far below the form (sev 3, phone).
3. **Issue 3**, the first page's promise (sev 3, every pass).
4. **Issue 4**, the box nobody reads (sev 3, every pass).
5. **Issue 6**, the unsigned draft (sev 2, every draft; chosen over 7, 8, 9 because it is the last step before the seller sends something, and it touches every draft).

Issues 7 to 16 stay open (7, 8, 9, 10, 11, 12, 13 are the next ones, in that order of reach).
