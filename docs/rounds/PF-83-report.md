# PF-83 report: your own company

15 December 2026. Branch `pf-83-own-company`, on top of `pf-82-real-research`. No paid call was made. No `.env` file was opened and the access code was never typed.

## What now works

1. **Two optional fields on Find leads:** "Your company's name" and "Your company's website". The description stays; the fields add to it.
2. **Your own company is left out of every list.** Code compares the lead's company domain (same domain or a subdomain, with or without `www.`) and company name (capitals, accents, punctuation and a closing "GmbH", "Inc" and the like do not count). The count and the reason ("your own company") show under "Left out by your profile", and each left-out lead names its reason.
3. **A list of companies to leave out** (customers, competitors, partners), names or web addresses, one per line. Same rule, own reason ("on your leave-out list").
4. **A website, when given, makes a better proposal.** The server reads up to 3 pages (same reader, robots.txt and quote rules as company research); the AI may rest a field of the profile on a quote from a page, shown as "From your website" with the page's address. You still confirm. If the site cannot be read, the page says why and the description alone is used.
5. **Saved only where saved lists are saved:** the company's words sit inside the confirmed profile in this browser's storage. The privacy page says the website is read when given (DRAFT words).
6. **Tests:** matching (www, subdomains, capitals, GmbH and Inc, a name that only starts with yours), the website step on saved pages and answers, the route, the saved-list round trip, and browser tests on a computer and a phone.

## Checks

- `npm run verify`: tsc OK, lint 0 errors and 0 warnings, 125 files, 2,983 tests passed, build OK.
- New browser tests (e2e/pf83.e2e.ts): 8 tests on a computer and on a phone, 16 passed, with axe (no finding) and no sideways scroll on Find leads with the new fields.
- Full browser suite: see the end of this file.

## What I did not do, and what is weak

- **The real AI has never been asked with website pages.** No paid call was allowed. The new instruction text (docs/wording/ICP-SITE-NOTE.md) is untested on a real model; the checks in code (a quote must stand on a page, by the research rules) protect the profile, but how good the proposals are is not known.
- **No real website was read.** The reading code is the research reader, tested on saved invented pages; the server route with data on was not run against a real site.
- **A live search can still return your own company's leads** and bill a credit for each, because the name, website and list are not in the request to the lead database. They are removed from the list afterwards. Putting the domains in the request would save those credits; it changes the live request, so it is yours to decide.
- A name must match as a whole. "Kestrel" does not leave out "Kestrel Sample Robotics". Chosen on purpose (see DECISIONS).
- The "website" is also a plain field when AI is off: then it only helps leave out your own company.

## For the owner

Approve or change the **22 DRAFT sentences** and the **DRAFT AI instruction text** (docs/WORDS-TO-APPROVE.md). Confirm the four builder's choices in docs/DECISIONS.md (where the words live, how names match, how the list is read, 3 pages cut to 4,000 characters).

## Full browser suite (added when it ended)

On the PF-83 tip: **415 passed, 23 skipped, 1 failed** (25.6 minutes). The one failure was `e2e/outreach.e2e.ts`, "a saved list's leads appear … nothing is sent", on the phone only. It asserts that using the board makes no request at all; two requests were seen, both Next's own prefetch of the footer's page `/plans` (header `next-router-prefetch: 1`, nothing of ours in it). It repeated 3 of 3 on its own. Cause (found with a debug run): on the phone the footer comes into view only when the list gets short, and the prefetch happens then; before PF-83 the Find leads page was shorter, so the page had already been prefetched earlier in the same test. It is a test that was too strict about a request the router makes, not a request that carries data.

**Test change, disclosed:** in the PF-84 commit the test no longer counts that one kind of request (a GET of `/plans` with the prefetch header). Every other request, including any other prefetch, still fails it. After the change: outreach tests 24 passed on both projects, twice over.

