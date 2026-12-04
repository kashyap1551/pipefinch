# PF-4 — Fixes from PF-3, email drafts, the working screens (one lane; unattended after the push)

Reviewer decisions on the PF-3 "Needs you" list are below (2026-12-03). The owner has committed `.env.example` (adds `GROQ_MODEL`) himself.

## Before you start (owner present for one question)
- Push `pf-3-icp` with `-u` (asks the owner). The reviewer opens the pull request.
- `git switch -c pf-4-drafts`. From here on nothing should need a permission prompt: no installs, no provider or AI calls, no push. If a step would ask, skip it, note it, continue.
- Commit per part when `npm run verify` is green: `PF-4 <part>: …`.

## A. PF-3 fixes (reviewer decisions)
1. **Instruction text:** send only the body, never the title line. Replace "using only the allowed values given below" with "using only the values the answer format allows" and rule 3's "listed" accordingly. Keep it DRAFT; new hash in the report.
2. **Answer format size:** keep strict enums only for the small lists (size bands, roles, levels). Industries and countries become plain strings in the answer format and are mapped in code to the vocab (exact match after lowercasing and trimming, plus a small, tested alias table such as "UK" → "united kingdom", "Deutschland" → "germany", "IT services" → "information technology and services"). Anything that doesn't map is dropped and named in `notes`. Report the new request size in characters.
3. **Scoring rules (fixed before the first measured run):** the role rule fails if any "must not" role is proposed; a buyer may have no role only when its levels include owner or cxo (allow that in the ICP type, the ranking and the T1 key); a buyer with no levels FAILS the level rule. Update TEST-BUSINESSES.md's scoring section to say exactly this, dated.
4. **"Any industry"** stays "met" with the reason "any industry accepted". Keep.
5. **AI route:** `POST /api/profile` gets the same owner access check as search, plus a daily cap for OUR Groq key (`AI_DAILY_CALL_CAP`, default 20, same in-memory store, same tests). Without a valid code the page offers only the examples.

## B. Email drafts — the second AI job
- lib/email/draft.ts: `draftEmail({ lead, icp, sellerDescription, language: "en" | "de" })` via `generateText` + `Output.object`: `{ subject, body, factsUsed: [{ fieldPath, value }] }`.
- Instruction text in docs/wording/EMAIL-INSTRUCTIONS.md (write it, DRAFT, hash pinned): short (max 120 words), one clear ask, no flattery, no invented familiarity ("I saw your post", "congrats on…"), no claims about the seller beyond the seller's own description, German uses formal "Sie", no links, no attachments.
- **Code checks after the model:** every `factsUsed` value must equal the lead record's value at that field path; every company name, person name, job title, city and industry that appears in subject or body must come from the lead record or the seller description, else the draft is rejected with a plain reason; banned-phrase list (EN + DE) rejects; length limit enforced. A rejected draft is never shown as usable.
- AI off → a clearly labelled template draft built by code from the lead's fields (no AI), so the flow works in demo.
- Saved answers in fixtures/groq/ (good EN, good DE, one with a made-up fact, one with a banned phrase); `npm run eval:email -- --dry` scores them. A real run needs `EMAIL_EVAL_GO=yes` from the owner; never set it.
- Route `POST /api/draft` with the access check and the AI cap.
- Every draft screen shows (DRAFT wording): "Pipefinch never sends emails. In Germany and the EU, cold email to businesses can need prior consent — check before you send."

## C. Demo data that fits the examples
- For each of T1–T5, 8 invented leads at invented companies (example.com-style domains) built to land as roughly 2 High, 3 Medium, 3 Low against that example's profile, including one with HQ country ≠ person country and one without a role (title-only). Tests pin the expected bands.

## D. Working screens
- Results (on /profile after confirm): pick leads (checkbox), "Find email" per picked lead (demo: invented statuses; live: the existing email route), "Draft email" (EN/DE toggle) opening the draft with its facts-used list and the consent note, "Copy" button, "Open on LinkedIn" when a LinkedIn URL exists (opens the URL, nothing else).
- "Download CSV" (HubSpot / Pipedrive choice) for the picked leads, using lib/csv/export.
- /import: upload a CSV, show the skipped-row report, rank the imported leads against the confirmed profile.
- Owner mode: an access-code field (password input, kept in page memory only, never stored) that unlocks live search, email lookup and AI when the server allows them.
- axe clean at both sizes; e2e covers: example → profile → results → pick → draft (template) → download CSV; import → ranked.

## Report → docs/rounds/PF-4-REPORT.md
Status line, one line per part, new instruction-text hashes and request sizes, eval dry tables, everything DRAFT for the owner, anything skipped. Update docs/HANDOFF.md. Then stop.
