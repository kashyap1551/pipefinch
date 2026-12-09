# PF-67 report: launch check on the live site

Branch `pf-67-live-check` (from `main` at `5bee869`, which holds PF-66). GitHub: left to the reviewer.

## Decide before merging

1. **A new preview picture and tags for a pasted link** (the one finding that needed new files). The picture is made by code from the landing page's approved promise and approved line; no new sentence. Look at it once: `app/opengraph-image.tsx` (a navy picture, "Pipefinch", "Know who to sell to this week, and why."). It only shows after the next deploy of `main`.
2. **The three filter dropdowns on Leads are 40px high now, not 36px.** The list starts 4px lower (first row at most 409.5px on a phone; the limit is 422). No test needed a change.

Nothing else needs a decision.

## Is live the latest? Yes

- `npm run smoke:live`: **VERDICT: SHIP**, 104 of 104 checks passed, at both sizes (1440 by 900 and 390 by 844).
- Proof it is the latest build of `main`: the smoke test builds `main` locally and compares the words of five pages and the demo's leads with the live ones, line by line: home 59 lines, find leads 339, leads 74, privacy 50, plans 18/27, "no difference" on every one. The newest README picture's screen (the lead panel with "Why this fit" and "Show the record") is on live and works (opened on a phone, see the walk).

## The first minute (cold visit, no stored data, demo path)

| Size | Clicks to see the main job (ranked leads with fit) | Home page loaded | From the first request to the first lead in view |
|---|---|---|---|
| 1280 by 800 | 2 ("Try the demo", then "Confirm profile and find leads") | 0.45 s | 1.1 s |
| 390 by 844 | 2 | 0.62 s | 2.2 s |

A third click on a lead opens its panel with the reasons. The first lead (Taylor Example) is inside the first screen at both sizes. smoke:live's own timing: median 0.9 s (live) against 1.1 s (local build).

## How it was walked

`scripts/live-walk.ts` (not part of `verify`; run with `npx tsx scripts/live-walk.ts`). It opens a fresh browser for every page, so nothing is stored. It aborts every request that is not a GET, and every call to the site's own `/api/`, except the demo's search (a `demoSet`, no code, no key), the same one request smoke:live lets through. No access code was typed, and no AI or paid control was pressed. Pictures and a JSON are in `private/live-check/` (git ignores it).

Pages, at both sizes: `/`, `/start`, `/start?example=US`, `/results`, `/workspace`, `/outreach`, `/import`, `/settings`, `/privacy`, `/plans`, `/profile` (redirects to `/start`), and an address that matches nothing.

Checks per page: status, load time, horizontal overflow, one `h1`, title, meta tags, broken pictures, hit areas under 40px, a focus ring on the first 30 Tab stops, console errors and warnings, failed requests, other hosts.

## Findings

| # | Page, size | What a visitor sees | Result |
|---|---|---|---|
| 1 | Every page, both sizes | A pasted link has a title and a description but **no preview picture and no site name** (no `og:image`, no `og:site_name`, no card type). | **Fixed.** `app/siteMetadata.ts` (address, site name, large card), `app/opengraph-image.tsx` (1200 by 630 picture), `app/ogColours.ts`. `tests/sharing.test.ts` (5 tests) failed before and passes after. The built head now has `og:image` (absolute address), its size and alt text, `og:site_name`, `twitter:card`, and the picture answers 200 as PNG. |
| 2 | Leads, 1280 and 390 | The three filters (Fit, Country, Industry) are 36px high; the polish check asks for 40. The click sweep does not measure dropdowns. | **Fixed.** `min-h-10` in `app/RankedList.tsx`. `tests/dropdowns.test.ts` has a new test ("are not given a height under 40px") that failed with `min-h-9` and passes now. `e2e/pf53.e2e.ts` and `e2e/polish.e2e.ts` still pass (five rows at 1280 by 800; first row 393.5 to 409.5px on a phone, limit 422). |
| 3 | Start, a phone | "Suggest my customer profile" is the main button, and with no access code it answers "Suggesting a profile from your own text needs the access code. Try one of the examples." That is honest and names the way out. It could not be pressed live (it would call the AI route), so I pressed it on a local build of the same code with no keys and no network: the message appears, and the browser console shows one `401` line. | **Listed.** A recruiter who types their own description meets this. A proposal (under an hour, no new sentence): when there is no access code, show the examples first and the textbox second. It changes the first page a recruiter reads, so it is the owner's and reviewer's choice. |
| 4 | The 404 page, both sizes | The frame, heading and two ways back show correctly. The console has one `404` line, which is the page's own status. | **Listed, not a defect.** |
| 5 | Start, Leads, Import (phone), the lists' small ticks | 16 by 16 ticks and 32px folded lines ("Access code", "Example profile") measure under 40. | **Listed, already decided.** The ticks sit in 36px labels and rows (the click sweep checks them); the folded lines are `data-qa-small` on purpose, so that what is under them starts high on a phone. Unchanged. |
| 6 | README on GitHub | The picture loads. Every link answers 200. One request for `docs/rounds` first answered 429 (GitHub's rate limit); asked again once it redirected to the folder and answered 200. | Nothing to fix. |

No horizontal scroll on any page at either size; one `h1` on every page; the title is right on every page; the focus ring shows on every one of the first 30 Tab stops of every page; no picture is broken; only `pipefinch.vercel.app` is asked (no third-party host).

## Console errors and warnings

- On the live pages, at both sizes: **none** on the 11 real pages and on the first-minute path.
- The address that matches nothing: one `error`, "Failed to load resource: 404", which is the 404 itself.
- Local build, "Suggest my customer profile" without a code: one `error`, "Failed to load resource: 401". Expected; the page shows its message.
- Warnings: none on any page.

## Links

Every link on the live pages answered 200: the nine app pages, `/start?example=US`, and the GitHub repository. The README's links (live site, demo, case study, business case, CRM webhook, details, decisions, rounds, plans, privacy) and its picture all answer 200 on GitHub. The privacy page's contact is a `mailto:` link; it was not opened.

## Silent failures (docs/qa-kit/silent-failure-hunter.md)

Looked for anything that differs live from local.

- **An empty list where demo data should show:** no. "Try the demo" and "Confirm" show 8 leads live, the same 74 lines as the local build.
- **A request that fails without a message:** the one route a visitor can reach without a code that fails is the profile (finding 3), and it explains itself. The routes write a `route_error` log line on a server fault (PF-61).
- **A setting missing in production:** the live site's own switches show up in its page text: "Demo data" badge (data off), and the AI button present (AI on), with no key reached by anyone without the code. Nothing was pressed that would test those keys.
- Not tested, by rule: a real search, a real email lookup and a real AI draft with an access code.

## Changed

- New: `app/siteMetadata.ts`, `app/opengraph-image.tsx`, `app/ogColours.ts`, `tests/sharing.test.ts`, `scripts/live-walk.ts`.
- Edited: `app/layout.tsx` (uses `SITE_METADATA`), `app/RankedList.tsx` (one class), `tests/dropdowns.test.ts` (one test).
- `docs/HANDOFF.md`, this report.
- The colour guard in `tests/theme.test.ts` first failed on the picture's navy values (it allows no hex in a `.tsx` screen). I did not change it. The values live in `app/ogColours.ts`, and `tests/sharing.test.ts` fails if one stops being a value of `.navy` in `app/globals.css`.

## Checks

- `npm run verify`: exit 0. tsc OK; lint 0 errors, 0 warnings; 101 test files, 2,431 tests passed; build OK.
- `npm run e2e`: 351 passed, 22 skipped by design (the same counts as on 9 December).
- `npm run smoke:live`: SHIP, 104 of 104.
- GitHub: left to the reviewer.

## Not changed on purpose

- README and docs/DETAILS.md say "On 9 December 2026, 2,423 unit tests ... passed". That is a dated statement and still true; the number is now 2,431. I left it so as to touch no approved sentence.
- `UI.description` ("A B2B sales workspace. This version shows invented demo data only.") is on every page, also on the live site with the access code. It is approved wording, so I kept it.

## Out of scope

- Real search, email lookup and AI drafts with an access code (rule: no paid or AI call without a go).
- A real iPhone, VoiceOver, Safari and Firefox on the live site (the engines are in the browser suite, not on live).
- Whether the preview picture looks right inside WhatsApp, Slack, LinkedIn or iMessage: I checked the tags and the picture, not each app. Chat apps cache a picture for some time, so the first paste after the next deploy may show the old card.

## A failure that would surprise a junior engineer

`opengraph-image.tsx` cannot read the page's CSS variables, and the repo's colour guard forbids hex values in screens, so a picture that "should just use the theme" has to hold its own copies of the navy. They sit in one file and a test ties them to the stylesheet. If someone changes `.navy`, that test fails (on purpose) and the picture is changed by hand.

Also: the picture's address is made from `metadataBase`, so it is set to the live address. I did not verify in the docs what Next.js does without it (the page I read does not say), so this is a precaution: a preview build's own address could be one that a chat app cannot fetch.

## Did we solve the right problem?

Yes for the question asked: tomorrow's recruiter meets a site that is the latest build, reaches the main job in two clicks and about a second, and has no console noise, no dead link and no horizontal scroll. The two things the walk found that a recruiter would feel are the missing link preview (fixed) and the profile button that asks for a code (listed). The second is the bigger one: the most obvious thing to do on `/start` is to type a description, and that path is closed to everyone without the code. The demo path is open, one click away, and is what the home page's main button leads to; whether `/start` should lead with it too is the reviewer's call.
