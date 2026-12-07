# Real leads for people with the owner's access code: the plan

Written 2026-12-07 by Claude Code for the reviewer's round PF-39 (parts B to E); updated in PF-40. **Status: built in PF-40** (branch `pf-40-launch`; not merged, not deployed, nothing set on the public host). Section 3 below is kept as the record of what was asked; **no shared store is needed** (decided 2026-12-07, docs/DECISIONS.md). The public site is still the demo until the owner sets the names of section 4.

## 1. The decision and the money rule

On 2026-12-07 the owner decided, in chat: people who have his access code should be able to try Pipefinch on their own business with real leads, on the public site. This replaces the decision of 2026-12-03 ("live features are for your own computer only") for code holders. Without the code the site stays the demo it is today. (docs/DECISIONS.md, 2026-12-07.)

**Money rule: free plans and prepaid credits only. Nothing may be able to charge the owner's card.**

## 2. The limits (fixed by the reviewer, part D)

- One search returns at most **5 real records** (PF-41, the owner's decision of 2026-12-07; it was 10 in PF-40). A search that asks for more is refused. A month of 100 credits is then about 20 searches for everyone together.
- **Monthly reserve:** a search is refused when People Data Labs has fewer than **10 records** left, and an email lookup when Hunter has fewer than **2** left. The words (APPROVED 2026-12-07): "This month's free real leads are used up. Try an example, or rank your own list."
- The existing daily caps stay: `pdl` 20 records, `hunter` 5 lookups, `ai` 20 calls (settings `PDL_DAILY_RECORD_CAP`, `HUNTER_DAILY_LOOKUP_CAP`, `AI_DAILY_CALL_CAP`). They are counted in one server's memory today (lib/limits/memoryStore.ts) and must count across servers and restarts before any of this is switched on.
- The access code needs at least 24 characters (enforced in instrumentation.ts). The owner gives a new one only to people he chooses.
- AI: the profile step stays on Groq. Drafts use the template unless live check 4 passes; then the owner may set OpenRouter on Vercel too (prepaid, with the key's own limit).
- The page shows one plain line for code holders, "Real leads left this month: about {n}" (APPROVED 2026-12-07), from the number part C reads. With no number, nothing is shown.

## 3. How the counter is shared: **not needed** (decided 2026-12-07)

**The owner's answer: no shared store.** Every provider account is a free plan with no payment card, and each stops at its own limit (Hunter: 429; Groq: 429; People Data Labs: 402; OpenRouter, if set: prepaid credits and the key's own $2 limit, 402 or 403). So **our daily caps are fairness limits, not the money guard**: they stay counted in each server instance's memory (lib/limits/memoryStore.ts), and a restart or a second instance counts from zero. What PF-40 built instead of a store: the monthly numbers are read from the providers' own answers (section 3.1: PDL's `x-totallimit-remaining` from the search's own response, never an extra request; Hunter's free `GET /v2/account`, at most once every 10 minutes). The rest of this section is the PF-39 record of what the docs say.

### What the docs said (PF-39, the record)

The round says: first try to read what is left from the providers; only if that is impossible, a free shared store; and if that store's free plan needs a payment card, stop and ask.

### 3.1 Option 1: read what is left from the providers

**Hunter: yes.** Source: https://hunter.io/api-documentation, section "Account Information", read 2026-12-07.
- `GET https://api.hunter.io/v2/account`; the key goes in the `api_key` query parameter, the `X-API-KEY` header or `Authorization: Bearer`. "This call is free."
- The answer holds `data.requests.searches` and `data.requests.verifications` (and `data.requests.credits` when the team has one credits pool), each with `used`, `available` and `remaining`; the docs say to read `remaining`, because `available` does not drop as quota is used. `data.reset_date` is the day the quota resets. (The docs print the date unquoted, so its exact format is unclear.)
- A used-up quota gives `429` "You have reached your usage limit" (the page's error table, status codes only).
- Not stated: the account call's own rate limit; the free plan's monthly figure on the parts of the page that could be read word for word.
- There is also a beta `GET https://api.hunter.io/v2/usage` ("free and does not consume any credits"), not needed.

**People Data Labs: not in a form we can rely on.** Sources, read 2026-12-07: https://docs.peopledatalabs.com/docs/usage-limits.md, https://docs.peopledatalabs.com/support/billing/check-credit-usage.md, https://docs.peopledatalabs.com/support/billing/how-credits-work.md, https://docs.peopledatalabs.com/support/billing/compare-plans.md, https://docs.peopledatalabs.com/support/troubleshooting/out-of-credits.md.
- There is **no usage or account endpoint** (none in the docs index, https://docs.peopledatalabs.com/llms.txt). Usage is shown in the dashboard's Usage tab, a web page.
- What exists: "Each API response includes credit headers", among them `x-totallimit-remaining` ("The total number of credits that you have available to consume, which includes both purchased and overage credits"). "Once `x-totallimit-remaining` reaches zero, all API requests will return `402` errors." Free plan: "Up to 100 monthly records. Contact data is not included."
- The usage-limits page reads the header with a `HEAD` request (Python) or `GET` (curl) on `https://api.peopledatalabs.com/v5/person/enrich`. **Whether such a request is billed: NOT STATED.** The general rule is "Unsuccessful requests are not billed", with no word on header-only requests.
- **Whether the total resets every month on the Free plan: NOT STATED.** The dashboard speaks of "your current term", which no page defines; the rollover and billing-cycle pages speak of paid plans.
- So the number is only known after a call, or by a pre-check request whose cost the docs do not state. Guessing either would break the rule "if the docs are unclear, do not guess" and could cost a record.

**Result: option 1 is not possible for both providers.** (Hunter alone would be.)

### 3.2 Option 2: a shared counter in a free store

The store that fits is Upstash Redis through Vercel's Marketplace (Vercel KV no longer exists: https://vercel.com/docs/redis, last updated 2026-01-13: "Vercel KV is no longer available … For new projects, install a Redis integration from the Marketplace"). Read 2026-12-07:
- Upstash's free plan: 250 MB data, 500K commands a month, 10 GB bandwidth, 1 database (https://upstash.com/pricing/redis).
- **A card for the free plan: NOT STATED** on any page read. The only card text is for upgrading: "Once you enter your credit card, your database will be upgraded to the pay-as-you-go plan and limits will be updated."
- **What happens when the free limit is passed: NOT STATED** (refused or charged). The pay-as-you-go FAQ says only that limits may be rate-limited and that a budget cap exists "only for the pay-as-you-go plan".
- **Whether a Vercel Hobby account needs a payment method to install a Marketplace storage product: NOT STATED** (https://vercel.com/docs/marketplace-storage, last updated 2026-09-17: "Unified billing: Pay for storage resources through your Vercel account"; available on all plans).

The round's rule is: if its free plan needs a card, stop. The docs neither say it needs one nor say it does not, and the money rule needs a certain answer. **So this part stops, and no code was written for it.**

### 3.3 The question for the owner

1. **Upstash:** when you (not Claude) open the Upstash Redis page in the Vercel Marketplace, does choosing the "Free" plan ask for a card on Vercel or on Upstash, and does the plan say what happens at 500K commands (refuse, or charge)? If it asks for no card and says it stops, say so in chat, and the reviewer writes the next round for the shared counter (daily caps and a monthly count of PDL records and Hunter lookups kept there). If it asks for a card, or says nothing, the answer is no.
2. **Or read the provider's number instead:** a real run of one header read on PDL needs your explicit go (rule 2). It would show whether `x-totallimit-remaining` is free to read and equals the dashboard's "total credits remaining". The reset each month stays unconfirmed unless PDL's support says so; an email to them is the other way.
3. **Or leave it:** the public site stays demo-only for everyone, as today, and the 2026-12-07 decision waits.

(Answered by the owner on 2026-12-07: no shared store, see the start of this section.)

## 4. What the owner sets on Vercel (names only, never values)

Only after PF-40 is merged. Not set today.

| Name | What it is | Set to |
| - | - | - |
| `PIPEFINCH_ACCESS_CODE` | The new access code, made with `openssl rand -base64 32` (at least 24 characters). Given only to people the owner chooses. | a value only the owner knows |
| `DATA_ENABLED` | Live lead search and email lookup on | exactly `true` |
| `AI_ENABLED` | AI (profile, drafts) on | exactly `true` |
| `OWN_KEYS_ENABLED` | People's own provider keys | **stays off (unset)** |
| `PDL_API_KEY`, `HUNTER_API_KEY`, `GROQ_API_KEY` | The free keys | free-plan keys |
| `PDL_DAILY_RECORD_CAP`, `HUNTER_DAILY_LOOKUP_CAP`, `AI_DAILY_CALL_CAP` | The daily caps | optional; defaults 20, 5 and 20 |
| `DRAFT_PROVIDER`, `DRAFT_MODEL`, `OPENROUTER_API_KEY` | Only if live check 4 passes: OpenRouter for the drafts, with a prepaid key that has its own spending limit | optional |
| (none) | No shared store: nothing else is set | |

## 5. What happens when each free allowance is used up

| Allowance | What the provider does (source) | What Pipefinch shows |
| - | - | - |
| People Data Labs, 100 records a month | At zero credits "all API requests will return `402` errors" (https://docs.peopledatalabs.com/docs/usage-limits.md; "`payment_required` means your account has used all of its available credits", https://docs.peopledatalabs.com/support/troubleshooting/out-of-credits.md). Overage credits are mentioned in the header's definition; whether a free account can have any is NOT STATED. | Built in PF-40: the reserve (under 10 records left, from the last response's header) refuses before this, and a 402 gives the same words: "This month's free real leads are used up. Try an example, or rank your own list." (APPROVED 2026-12-07) |
| Hunter, free credits | `429` "You have reached your usage limit" (https://hunter.io/api-documentation, errors table). | Built in PF-40: refused below 2 left (from the free account call, at most once every 10 minutes), with "This month's free email lookups are used up."; a 429 gives the same words. |
| Groq (profile) | The free plan limits requests and tokens (docs/DECISIONS.md, "Groq"); a limit gives a 429, shown as "The AI service is busy." | The existing message. |
| OpenRouter (drafts, if used) | Prepaid: no credits gives `402`, a spent key limit `403` (https://openrouter.ai/docs/api-reference/errors); the eval stops cleanly on both (PF-38). | The template, as with any failed draft call. |
| The daily caps | Ours: "Today's AI calls with the shared key are used up." and its search and lookup twins. | Existing messages (lib/search/messages.ts, lib/email/draftMessages.ts). |

## 6. Words and pages (applied in PF-40)

The privacy page (app/privacy/text.ts) says today, truthfully, that live features "are meant for the owner's own computer". Changing it now would make a public page say something that is not true, so **it was not changed in PF-39.** The sentences below were approved by the owner on 2026-12-07 and replace the line "They are meant for the owner's own computer." in the section "Owner mode, with live features" when the build is merged and switched on:

1. APPROVED: "Live features work only where they are switched on and only with an access code that the owner has given you. Without it, this site is the demo."
2. APPROVED: "When you press 'Search', People Data Labs receives the filters of your confirmed profile (industries, company sizes, headquarters countries, buyer roles and levels, and what to leave out) and the number of leads asked for, at most 5 (PF-41; it was 'at most 10' when the owner approved it). It does not receive your description."
3. APPROVED: "When you press 'Find email', Hunter receives that person's first name, last name and company web address."
4. APPROVED: "When you press 'Suggest a profile', Groq receives your business description. When you press 'Draft email', the AI service receives the lead's name, job title, role, level, company name, size, industry and headquarters, with your description, your buyers and the language."
5. APPROVED: "Real leads left this month: about {n}" (on the page, only when a number is known).

Most of this already stands in the privacy page for owner mode and is reused word for word; only sentences 1 and 5 are new, and sentence 2 adds "at most 10".

The checklist: docs/LAUNCH-CHECKLIST.md has a new section, "Settings for code holders (not switched on)", with the names, the switches and the steps to undo it. The section "Settings on the public host" above it stays true until then.

## 7. Tests, when it is built

With stand-ins for the providers or the store: two server instances share the cap; a restart keeps it; the reserve refuses a search (under 10 PDL records left) and a lookup (under 2 Hunter left); no settings at all still means the demo (tests/demoDefault.test.ts stays green).
