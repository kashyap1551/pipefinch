# PF-6c — Email drafts: the hyphen bug, two approved rules, see every draft

## Why
The owner's email eval (2026-12-04 ~04:10, hash fe5398b835, gpt-oss-120b): 1 of 4 accepted.
- warehouse-en and bakery-en: refused for the number "15". The drafts were not printed (only accepted ones are), but the German one wrote "15 Minuten" and passed, and the model writes hyphens as U+2011 (non-breaking hyphen), as in "LED‑Beleuchtung". Likeliest cause: "15‑minute" with U+2011 does not match the call-length exception in lib/email/draftCheck.ts (line ~110, `[\s-]*`). Confirm with a test before fixing.
- bakery-de: refused for "Inhaber", a job title not in the record (the record says "Geschäftsführer", levels owner and cxo). The check is right; the new rule 13 is the fix.
- The accepted German draft used the anglicism "retrofitet". New rule 14.
PR #5 merged PF-4 to PF-6b into main (587d858).

## Before you start
- `git switch main` and `git pull --ff-only`, then `git switch -c pf-6c-email`. No real AI call. No push until E.

## A. The hyphen bug
- Tests first: "a 15‑minute call" with U+2011, U+2010, U+2012, U+2013 and U+2014, and with a no-break space (U+00A0, U+202F) between number and word, in English and German. Then fix the check so every Unicode dash and space counts like "-" and " " there. A number above 60 minutes is still refused. Never loosen the number rule anywhere else.
- Also check the other places where the check reads words after a match (titles, cities) for the same problem, and say what you found.

## B. Two new rules (approved by the owner in chat, 2026-12-04)
Add to docs/wording/EMAIL-INSTRUCTIONS.md after rule 12, word for word, and set the title line to `# First email — AI instruction text (approved by the owner, 2026-12-04)` (the 12 rules were approved on 2026-12-03; remove the DRAFT label):

```
13. Mention the person's job only by the job title exactly as given.
14. In German, write natural business German: use a German word where a common one exists, not an English one.
```

Update hashes, tests and docs/WORDING.md.

## C. See every draft
The email eval prints every draft, accepted or refused, with its subject and body (they are about invented leads), and for a refused one the reason above it. The table stays as it is.

## D. Record
docs/DECISIONS.md: a dated line with the run above, the cause found in A, the two rules, and that the check itself was not loosened.

## E. Finish
- `npm run verify` and `npm run e2e` green. Commits "PF-6c <part>". Push `pf-6c-email` with `-u` (asks).
- Report → docs/rounds/PF-6c-REPORT.md with the new email hash and the owner's command:
  `AI_ENABLED=true EMAIL_EVAL_GO=yes npm run eval:email`
