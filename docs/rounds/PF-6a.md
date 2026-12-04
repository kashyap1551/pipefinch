# PF-6a — Users choose industries themselves (no AI change)

The owner decided in chat (2026-12-04) to add all four:
1. **Fill it in myself:** an empty profile form, without the AI.
2. **Searchable industry picker:** type to find one of the 147 industries, grouped.
3. **Up to 5 industries** instead of 3.
4. **Pick industries before the AI:** the user's choice wins over the AI's.

No real AI call, no change to the instruction text (it stays approved, request hashes unchanged), no change to any test key. Parts A to E are the industry choice; G and H are two code fixes from the latest eval.

## Before you start
- The owner's 8-business eval has finished; you may start.
- You are on `pf-5d-model-rules`. `git switch -c pf-6a-industry-choice`. No push until F.

## A. Fill it in myself
- On the profile page, next to the description and the examples, a button that opens the same confirm form, empty (no industries, sizes, countries or buyers; "Any industry" not ticked). It works with AI off and without the access code.
- The same required-field checks apply before a search (lib/icp/form.ts). The search then runs as it does today (demo leads without a code, live with the code).
- No AI call is made on this path (test it).

## B. Searchable industry picker
- One accessible picker used for both "Industries" and "Industries to leave out": type to filter the 147 names (match anywhere in the name, case-insensitive), arrow keys and Enter to choose, Escape to close, chosen ones shown as removable chips. Follow the WAI-ARIA combobox pattern; axe 0 serious and 0 critical.
- Groups: put the 147 PDL names into about 10 plain groups of our own (for example Health; Finance and insurance; Industry and manufacturing; Transport and logistics; Food, drink and hospitality; Technology and media; Retail and consumer; Public sector and education; Professional services; Energy, farming and materials). Every name in exactly one group; a test proves all 147 are covered once. Group names are DRAFT wording.
- With an empty search box, the list shows the groups with their names; with text, a flat filtered list.
- Use plain names as today (the `show` function).

## C. Up to 5 industries
- `MAX_INDUSTRIES` becomes 5 for the form and the confirmed profile. The AI still proposes at most 3 (approved text, unchanged); the user may add up to 5.
- Check that the PDL query and ranking handle 5 (tests). Note in the report whether more industries changes the credits a search uses (read lib/providers/pdl.ts and PDL's docs; credits are per record returned, as far as we know: confirm).

## D. Pick before the AI
- On the description step, an optional "Industries you already know" picker (same component, up to 5).
- If the user picked any, then after the AI answers, code replaces the AI's industries with the user's picks, clears "any industry", and shows the evidence for that field as "chosen by you" (DRAFT). Everything else the AI proposed stays.
- The picks are NOT sent to the AI (the request and its hash stay exactly the same). Test that the request is unchanged.
- With AI off, the picks carry into the "fill it in myself" form.

## E. Words
- All new labels are DRAFT (list them in docs/WORDING.md and the report): the button, the picker's label, placeholder, empty-result text, "chosen by you", "Industries you already know", the group names.

## G. Two fixes after the AI answers (the request stays the same)
The owner's 8-business run (2026-12-04 ~03:20, hash 4aee38700a, gpt-oss-120b): T1 to T5 2 of 5 (T2, T5); held-out 2 of 3 (H2, H3). Two misses come from our code, not the model:
1. **H1 quote check:** the model quoted `"practice owners" and "practice managers"`. Both pieces are word for word in the description ("practice owners and practice managers"), but the check refused the whole quote and emptied the buyers. Fix: when a quote holds several quoted pieces, check each piece on its own; accept if every piece is in the description. Words that are not in the description still fail. Tests, including this case.
2. **T1 industry too broad:** the description says "restaurants", which is an exact name on our list, but the model chose only "hospitality". Fix (plain code, a general rule): after the AI answers, add any industry list name that appears word for word (case-insensitive, a plain plural "s" allowed) inside the AI's own **industries quote**, up to the limit of 5. Never from the exclusions quote; never when "any industry" is set. Record it in DECISIONS as a product rule ("code adds industries the customer's own words name"). Tests.
Do not change any key, and do not add synonyms.

## H. Eval: a second, finer score
Under the two match lines, print the field score: how many of the 48 checks (8 businesses x 6 fields) passed, for T1 to T5 and H1 to H3 separately. This run would have been 43 of 48. Keep the match lines as the main score.

## F. Finish
- Unit tests for the picker filter, the group coverage, the override and the no-AI path; browser tests for: fill it in myself → search (demo), the picker by keyboard, pick before the AI (with a saved fake AI answer), 5 industries.
- `npm run verify` and `npm run e2e` green. Commits "PF-6a <part>". Push `pf-6a-industry-choice` with `-u` (asks).
- Report → docs/rounds/PF-6a-REPORT.md: what changed, the DRAFT words, screenshots of the picker (desktop and phone) saved under e2e/screenshots/pf-6a/.
