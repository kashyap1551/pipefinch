# PF-3 — The customer-profile builder (AI), one lane, owner present

Needs the owner awake: it installs two packages (asks). No real AI call in this round: tests use saved answers; the first real Groq run is a separate step with the owner's go.

Branch: see "Before you start".

## Before you start
- PR #1 (PF-1 → PF-1c) is merged into `main` on GitHub. The owner has committed `.env.example` (one new name, `OWN_KEYS_ENABLED`) on `pf-2r-review` himself, because you may not touch env files.
- Commit this round file's change on `pf-2r-review` (`PF-3: reviewer files`), then push `pf-2r-review` with `-u` (asks the owner). The reviewer opens the pull request.
- Then `git switch -c pf-3-icp`.

## 0. Packages
`npm install ai@^7 @ai-sdk/groq@^4` (the versions Career Co-pilot uses; read ~/Desktop/career-copilot-auto/package.json to match majors). Nothing else.

## A. Model and settings (copy Career Co-pilot's pattern, read-only from ~/Desktop/career-copilot-auto/lib/ai/ — CLAUDE.md rule 8: only that folder may be read)
- lib/ai/model.ts: createGroq with GROQ_API_KEY and GROQ_MODEL (default documented: `openai/gpt-oss-20b`), settings read at call time, errors name the variable never the value.
- lib/ai/settings.ts: temperature 0, a fixed seed, Groq reasoningEffort "medium" — one object, used everywhere.
- AI_ENABLED off (default) → never calls the model.

## B. Instruction text, pinned
- docs/wording/ICP-INSTRUCTIONS.md holds the DRAFT text (the reviewer's draft is in docs/drafts/ICP-INSTRUCTIONS.md — copy it unchanged). The code loads the same text; a test pins its SHA-256 (first 10 hex) so any edit is visible. Mark it DRAFT in docs/WORDING.md: no real run until the owner approves it.

## C. proposeIcp(description) — lib/icp/propose.ts
- Input: 20–2,000 characters (zod). Output via `generateText` + `Output.object` (strict structured output) with a schema built from lib/leads/vocab.ts enums: industries (≤3) or `industriesNote: "any industry"`, sizeBands, hqCountries, buyers (role + levels, ≤3), exclusions, and for EVERY field an `evidence` quote or the literal "not enough information", plus `notes`.
- Code checks after the model (never trust it): every evidence quote must be an exact substring of the input (case-insensitive, whitespace-normalised) or that field is reset to "not enough information"; every value must be in the vocab (the schema enforces it; test it anyway); duplicates removed; caps enforced.
- Change the ICP type so "any industry" is allowed with zero industries when `industriesNote` is set (dated decision line; update ranking so industry is then "met" for all leads except excluded industries).
- With AI off: return a clear "AI is switched off" result; the UI then offers the examples.

## D. "Try an example" without AI
- The 5 test businesses (docs/quality/TEST-BUSINESSES.md — copy from docs/drafts/) are the examples. Their answer-key "core" values form a fixed demo profile per example, so the whole flow works with AI off.

## E. Saved answers + eval harness (dry only)
- fixtures/groq/: invented model answers for T1–T5 in the exact AI SDK result shape, including one bad answer (a quote that isn't in the input, an out-of-vocab value) to prove the checks.
- scripts/eval-icp.ts: scores a proposal against an answer key with the rules in TEST-BUSINESSES.md; `npm run eval:icp -- --dry` runs on saved answers only. A real run requires `ICP_EVAL_GO=yes` set by the owner and prints the request hash first; never set it yourself.

## F. UI — /profile (and link from the home page)
- Text box (max 2,000) with a live counter, "Try an example" menu (T1–T5), a notice above the button saying what is sent where (DRAFT wording), "Suggest my customer profile" button.
- Result: an editable form (multi-selects from the vocab, chips), each field showing its evidence quote or "not enough information". "Confirm profile" → runs the search service (demo when data is off) → ranked leads with reasons (reuse PF-2N's table).
- axe clean at both sizes; e2e covers: example → profile → confirm → ranked table.

## Report → docs/rounds/PF-3-REPORT.md
Status line, packages installed (exact versions), the instruction-text hash, eval dry-run table (T1–T5 match yes/no on saved answers), what's DRAFT and needs the owner, then stop.
