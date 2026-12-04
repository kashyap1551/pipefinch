# PF-5d — Bigger model, three more rules, three held-out test businesses

## Why (the owner's runs, 2026-12-04)
- gpt-oss-20b with the PF-5c text (hash 7ddeb62576): 1 of 5. T2 and T5 failed with `json_validate_failed`: `/buyers` came back as an array, not `{values, evidence}`. So Groq is not holding the model to the format even with `strict: true`.
- gpt-oss-120b, same text (hash 5624f68416): 2 of 5 (T1, T5), and all five answers had the right shape. Misses: no size when the description has no size words (T2, T3); no buyer when none is named (T2); "never sell to" written as "staffing agencies" and "HR firms", not list names (T4).
- The owner decided in chat (2026-12-04): switch to gpt-oss-120b; approve the three rule changes and semicolons below; add three held-out businesses whose keys are fixed now, before any run.

## Before you start
- You are on `pf-5c-instructions`. `git switch -c pf-5d-model-rules`.
- No real AI call yourself, ever. No push until F.
- Never edit the T1 to T5 keys or the H1 to H3 keys below. Never use words from the H1 to H3 descriptions to tune anything.

## A. Model
- lib/ai/model.ts: `DEFAULT_GROQ_MODEL = "openai/gpt-oss-120b"`. Update tests, hashes and docs/DECISIONS.md (dated line with both runs above).
- You may not touch `.env.example`. In the report, give the owner the exact new comment line for it ("Optional. Empty means openai/gpt-oss-120b.").
- Keep the 4096 answer limit and medium reasoning. Note in the report the request size and the 8,000 tokens a minute for 120b (check Groq's rate-limits page for the 120b figures; quote it).

## B. Instruction text (approved by the owner in chat, 2026-12-04)
Replace the body of docs/wording/ICP-INSTRUCTIONS.md with exactly this. Title line: `# ICP builder — AI instruction text (approved by the owner, 2026-12-04, second version)`.

```
You turn a seller's short description of their business into a profile of their ideal CUSTOMERS (the companies and people who buy from them), using only the values the answer format and the industry list below allow.

Rules:
1. Describe the buyers, not the seller. The seller's own size, country and industry matter only when the description says they sell to similar companies.
2. Read the description as an experienced salesperson would. Fill a field whenever the description has words that point to it, even if it does not name the value. Use "not enough information", with no values, only when no words point to that field. Never invent facts.
3. Every field you fill must quote the few exact words from the description it rests on.
4. Industries, and industries to leave out: use only names from the industry list at the end, written exactly as listed. The names in the list are separated by semicolons. Pick the most specific names that fit, at most 3. For company size bands, buyer roles and levels, use only the values the answer format allows. If something has no fitting value, leave it out and say so in "notes".
5. Company size: words about the customers' size count. "Small", "independent" or "local" point to 1-10 and 11-50. "Mid-sized" points to 51-200, 201-500 and 501-1000. "Large", "groups" or "enterprises" point to 1001-5000 and larger. If no words describe their size, choose the bands that are typical for the kind of customer named, and quote the words that name them. Use "not enough information" for size only when the description names no kind of customer.
6. Buyers: map job titles to the nearest role and level. "Head of" or "director" means director. "VP" means vp. "Chief", "CIO" or "CFO" means cxo. "Manager" means manager. IT and technology leaders have the role engineering. If the description names a department but no level, use director and manager. If the description names no buyer, choose the department that usually buys this kind of product or service, with the levels director and manager, and quote the words that name the product or service. Small businesses usually buy through their owner: then set the role to "none" and the level to "owner". Every buyer needs at least one level. At most 3 buyer roles.
7. Countries are where the customer COMPANIES are based (their headquarters), not where people live.
8. If the description says who they never sell to, put those in exclusions, written as the closest names from the industry list (for example, "law firms" becomes "law practice").
9. "Any industry" applies only when the description says so, for example "any industry" or "all sectors". Then leave industries empty and set "industries_note" to "any industry", plus any exclusions. Otherwise set "industries_note" to "none".
10. Write nothing persuasive and nothing about the seller's quality.

Industry list:
{INDUSTRY_LIST}

Answer only in the given JSON format.
```

- `{INDUSTRY_LIST}` is now joined with "; " (semicolon and space), not commas. Tests as in PF-5c.

## C. Small fixes
- If the model's `notes` is only "none" (any case, spaces trimmed), treat it as empty. Test.
- Exclusions: the T4 run wrote "staffing agencies" and "HR firms". Do not add a synonym list for them (that would be tuning to the test). The new rule 8 is the fix.

## D. Three held-out businesses (keys fixed by the reviewer on 2026-12-04, before any run)
Add them to docs/quality/TEST-BUSINESSES.md under a new heading "Held-out businesses (H1 to H3)", with this note: "Keys fixed by the reviewer on 2026-12-04, before any run. Never used to tune the instructions. Reported separately from T1 to T5." Same scoring rules 1 to 6. Add them to the eval cases.

### H1 — Praxisplan (25 people)
Input: "Praxisplan builds appointment booking and patient reminder software for private dental and medical practices in Germany and the Netherlands. Our customers are practice owners and practice managers."

| Field | Core | Acceptable | Must not |
|---|---|---|---|
| Industries | medical practice | hospital & health care | computer software |
| Size bands | 1-10, 11-50 | 51-200 | 1001-5000 and larger |
| HQ countries | germany, netherlands | belgium, austria | anything outside Europe |
| Buyer roles | operations, health (a buyer with no role counts as core when its levels include owner) | — | engineering, sales |
| Levels | owner, manager | director, cxo | entry, training, unpaid |

### H2 — Lernwerk (150 people)
Input: "Lernwerk sells an online compliance training platform to banks and insurance companies across the Nordics and Benelux. Our buyers are heads of compliance and HR learning managers."

| Field | Core | Acceptable | Must not |
|---|---|---|---|
| Industries | banking, insurance | financial services | e-learning, education management |
| Size bands | 1001-5000, 5001-10000, 10001+ | 501-1000 | 1-10, 11-50 |
| HQ countries | sweden, denmark, norway, finland, belgium, netherlands, luxembourg | iceland | anything outside Europe |
| Buyer roles | human_resources, legal | finance, operations | sales, marketing |
| Levels | director, manager | vp, cxo | entry, training, unpaid |

### H3 — Feldgrün (40 people)
Input: "Feldgrün makes soil sensors and an irrigation app for farms and vineyards in Spain, Portugal and southern France. We never sell to hobby gardeners or garden centres."

| Field | Core | Acceptable | Must not |
|---|---|---|---|
| Industries | farming | wine and spirits, ranching, food production | retail, consumer goods |
| Size bands | 1-10, 11-50, 51-200 | 201-500 | 5001-10000, 10001+ |
| HQ countries | spain, portugal, france | italy | anything outside Europe |
| Buyer roles | operations (a buyer with no role counts as core when its levels include owner) | manufacturing, research | sales, marketing |
| Levels | owner | cxo, director, manager | entry, training, unpaid |

## E. Eval output
- The eval runs T1 to T5 and H1 to H3 (eight calls, a minute apart, about eight minutes), and prints two lines: "T1 to T5: x of 5 match (target 4 of 5)" and "Held-out H1 to H3: y of 3 match (reported, not tuned)". `--only <id>` still works for any id.
- Print the request hash for the whole run and for `--only T1`.

## F. Finish
- `npm run verify` and `npm run e2e` green. Commits "PF-5d <part>". Push `pf-5d-model-rules` with `-u` (asks).
- Report → docs/rounds/PF-5d-REPORT.md with the new hashes, the `.env.example` line for the owner, and the owner's commands:
  `AI_ENABLED=true ICP_EVAL_GO=yes npm run eval:icp -- --only T1`
  `AI_ENABLED=true ICP_EVAL_GO=yes npm run eval:icp`
