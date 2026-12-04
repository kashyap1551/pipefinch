# PF-5c — New profile instructions (owner-approved), the industry list in the request

## Why
The owner's first full profile run (2026-12-03 ~23:50, hash 5f5372f6f1, openai/gpt-oss-20b) worked technically but matched 0 of 5 keys. Patterns across all five:
- **Industries failed 5 of 5.** The model never sees our 147 industries: the answer format sends them as plain text and the request holds no list, yet rule 3 says "use only the values … allowed". So it left industries empty (T2, T3), picked a broad one (T1 "hospitality"), wrongly set "any industry" (T5), and wrote exclusions we could not map (T4 "staffing agencies", "other HR firms").
- **Sizes failed 5 of 5**: always "not enough information", even for "small", "mid-sized", "large". "Never guess" was read as "never infer".
- **Buyers**: no levels when none were named (T2, fails rule 5); nothing at all for "heads of quality and production" (T3); "hospitality" as the role for café owners (T1).
- T3 shows `quotes: no`. Find out why.

The keys in docs/quality/TEST-BUSINESSES.md stay exactly as they are. Never edit them, and never tune the instructions with words from the five test descriptions.

## Before you start
- You are on `pf-5b-no-null`. `git switch -c pf-5c-instructions`.
- No real AI call yourself, ever. No push until E.

## A. The instruction text (approved by the owner in chat, 2026-12-04)
Replace the body of docs/wording/ICP-INSTRUCTIONS.md with exactly this text. Title line: `# ICP builder — AI instruction text (approved by the owner, 2026-12-04)`. Remove the DRAFT label for this file in docs/HANDOFF.md and docs/WORDING.md.

```
You turn a seller's short description of their business into a profile of their ideal CUSTOMERS (the companies and people who buy from them), using only the values the answer format and the industry list below allow.

Rules:
1. Describe the buyers, not the seller. The seller's own size, country and industry matter only when the description says they sell to similar companies.
2. Read the description as an experienced salesperson would. Fill a field whenever the description has words that point to it, even if it does not name the value. Use "not enough information", with no values, only when no words point to that field. Never invent facts.
3. Every field you fill must quote the few exact words from the description it rests on.
4. Industries, and industries to leave out: use only names from the industry list at the end, written exactly as listed. Pick the most specific names that fit, at most 3. For company size bands, buyer roles and levels, use only the values the answer format allows. If something has no fitting value, leave it out and say so in "notes".
5. Company size: words about the customers' size count. "Small", "independent" or "local" point to 1-10 and 11-50. "Mid-sized" points to 51-200, 201-500 and 501-1000. "Large", "groups" or "enterprises" point to 1001-5000 and larger. If the kind of customer implies a size, choose the likely bands and quote the words that imply it.
6. Buyers: map job titles to the nearest role and level. "Head of" or "director" means director. "VP" means vp. "Chief", "CIO" or "CFO" means cxo. "Manager" means manager. IT and technology leaders have the role engineering. If the description names a department but no level, use director and manager. Small businesses usually buy through their owner: then set the role to "none" and the level to "owner". Every buyer needs at least one level. At most 3 buyer roles.
7. Countries are where the customer COMPANIES are based (their headquarters), not where people live.
8. If the description says who they never sell to, put those in exclusions.
9. "Any industry" applies only when the description says so, for example "any industry" or "all sectors". Then leave industries empty and set "industries_note" to "any industry", plus any exclusions. Otherwise set "industries_note" to "none".
10. Write nothing persuasive and nothing about the seller's quality.

Industry list:
{INDUSTRY_LIST}

Answer only in the given JSON format.
```

## B. The industry list
1. Our code replaces `{INDUSTRY_LIST}` with the names from `INDUSTRIES` in lib/leads/vocab.ts, exactly as written there, comma-separated on one line, in the list's own order. One place builds it; nothing else is added to the request.
2. A test: the request holds every industry name once, and nothing replaces `{INDUSTRY_LIST}` twice. Another: the file still has the placeholder exactly once.
3. Check lib/leads/vocabMap.ts maps every listed name to itself, for industries and exclusions alike (a test over all 147).
4. Print the new request size in characters in the report. Note it against the 8,000 tokens a minute (a request plus 4096 for the answer).

## C. The quote check (T3)
Find out why T3 scored `quotes: no` (its country quote ends with the description's last full stop). If our check is wrong (for example, about end punctuation or spacing), fix the check, with a test. Do not loosen it for words that are not in the description.

## D. Easier to read results
After the table, the eval prints for each business that failed one line per failed rule, in plain words, for example `T2 sizes: none proposed; key core 201-500, 501-1000`. The raw answer stays printed below.

## E. Finish
- Update request hashes, saved answers and tests. `npm run verify` and `npm run e2e` green. Commits "PF-5c <part>". Push `pf-5c-instructions` with `-u` (asks).
- docs/DECISIONS.md: a dated line with the 0-of-5 result, the causes above, the owner's approval of the new text, and that the keys were not changed.
- Report → docs/rounds/PF-5c-REPORT.md with the new hashes and both owner commands (one call, then all five):
  `AI_ENABLED=true ICP_EVAL_GO=yes npm run eval:icp -- --only T1`
  `AI_ENABLED=true ICP_EVAL_GO=yes npm run eval:icp`
