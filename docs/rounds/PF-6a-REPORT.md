# PF-6a report — users choose industries themselves

**Status:** built on branch `pf-6a-industry-choice`. `npm run verify` green (tsc, lint 0 errors, 1005 tests, build), browser tests 20 of 20 (desktop and phone). No AI, lead or email provider was called. The instruction text, the AI request and the answer keys did not change: the request hashes are still `4aee38700a` (all eight) and `6d156bc977` (T1 alone), now pinned by a test.

Before starting I checked that no eval was running on this Mac. I have not seen its results.

## What changed

- **A. Fill it in myself:** a button on the profile page opens the same form, empty. It works with AI off and without the access code. Missing fields are named before a search, as before. It makes no AI call (tested: the only request is the search).
- **B. Picker:** both industry fields are now "type to search", matching anywhere in the name. With an empty box the list shows 11 groups; with text, one flat list. Arrow keys, Enter, Escape, and chosen ones as removable chips. The accessibility scan found no violation with the list open.
- **C. Up to 5 industries:** the form and the confirmed profile allow 5. The AI still proposes at most 3. Search and ranking work with 5 (tested). The "never sell to" list stops at 100, the profile's own limit.
- **D. Pick before the AI:** "Industries you already know", up to 5. After the AI answers, your picks replace its industries, "Any industry" is unticked, and the field says "chosen by you". Everything else the AI proposed stays. The picks are not sent to the AI. With AI off they carry into "Fill it in myself".

## Does more industries cost more credits?

**Not per record.** People Data Labs charges 1 credit per profile returned:

- "We charge **per record retrieved**. Each person record in the `data` array of the response counts as a single credit against your total package." (https://docs.peopledatalabs.com/docs/reference-person-search-api)
- "Search APIs (Person, Company): 1 credit per profile returned" (https://docs.peopledatalabs.com/support/billing/how-credits-work)

Our search never asks for more records than the size you choose, so **the most a search can cost is unchanged**. More industries can match more people, so a search that used to come back with fewer than you asked for may now return more, up to that size. No page read says anything about the number of filter values and cost. A filter list may hold up to 1000 values.

## DRAFT words (also in docs/WORDING.md)

| Where | Words |
| - | - |
| button | Fill it in myself |
| picker on the description step | Industries you already know |
| under that label (new, not in the round file) | Optional, up to 5. They replace the AI's industries and are not sent to the AI. |
| picker labels in the form (existing words) | Add an industry · Add an industry to leave out |
| placeholder | Type to search industries |
| nothing matches | No industry matches your search. |
| 5 chosen (new, not in the round file) | That is the most you can choose. Remove one to add another. |
| under picked industries | chosen by you |
| above the empty form (new, not in the round file) | Filled in by you. No AI was used. |
| screen readers only (new, not in the round file) | A form is ready to fill in. |
| groups | Health · Finance and insurance · Industry and manufacturing · Transport and logistics · Food, drink and hospitality · Technology and media · Retail and consumer · Public sector and education · Professional services · Energy, farming and materials · Arts, sport and leisure |

All 147 names are in exactly one group (tested). I added the eleventh group, "Arts, sport and leisure". The placing is my judgement, for example accounting under Finance, construction under Industry, semiconductors under Technology. Change any in lib/leads/industryGroups.ts.

## Screenshots

In e2e/screenshots/pf-6a/, each as `-desktop.png` and `-phone.png`: `picker-groups`, `picker-search`, `picker-chosen`, `picked-before-ai`, `five-industries`. That folder is not committed, so they are only on this Mac; `npm run e2e` makes them again.

## Behaviour to know

- If you pick an industry that the AI also puts under "never sell to", it stays in both lists, and leads of that industry are left out of the results. Nothing on the page warns about it.
- Picks apply to an AI answer and to "Fill it in myself". Choosing one of the fixed examples ignores them.
- Changing the picks after a form is open does not change that form.
- "Fill it in myself" replaces a form that is already open, with any edits in it.
- With a hand-filled profile and no description, an AI email draft is refused with the existing message asking for a description. The template draft still works.
- "Pick before the AI" was tested with a saved invented answer, not a real one. The picker was tested by keyboard and accessibility scan, not with a real screen reader.

## Changed on purpose (tests)

- "At most three industries" now says five, because you changed the rule.
- New: unit tests for the filter, the groups, the picks override, the empty form and the unchanged request; four browser tests (fill it in myself, picker by keyboard, pick before the AI, five industries).
