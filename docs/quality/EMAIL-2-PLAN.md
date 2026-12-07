# EMAIL 2 — the plan, written and scored before any email change (PF-36, Part B)

Written 2026-12-07 by Claude Code for the reviewer's round PF-36. Nothing in this file was changed after the first AI-free numbers below were taken. The new checks were written as separate functions and **not yet used** by the draft checks when the numbers in section 4 were taken (`fillerReasons` and `targetingReasons` in lib/email/draftCheck.ts; the phrase lists in lib/email/draftWords.ts). Wiring them in, the new instruction text, the signature and the template change come after this file.

No AI call, no provider call. Every lead and company named here is invented.

## 1. What changes

**The hook.** A first email says why it is written to this person now, from the record. When the lead is "New in role" (the ranking's rule and clock of PF-35: a job start in the current month or the three months before; for an invented demo lead, the fixed day 6 December 2026), the model gets one more fact, `person.startedInRole`, written as the month and year ("October 2026"). The email then begins with it as a plain fact: "You started as Head of Operations at Kestrel Sample Logistics in October 2026." The fact is given only then; for any other lead it does not exist. `factsUsed` must name it when the draft uses it. The template gets the same sentence by code, in both languages (DRAFT).

**No filler opening.** Rules 17 and 18 of the instruction text say to begin with the reason to write and never with a sentence about the writer ("I'm reaching out", "I am writing to you because", "My name is", "this aligns with your responsibilities"). Code backs the rule: twelve more phrases in English and German are refused wherever they stand in a draft.

**No targeting sentence.** Rule 19 says never to tell the person whom the seller is looking for. Code backs it: a draft is refused when one sentence names a bound of the profile's company sizes next to a word for the people of a company ("200 bis 5 000 Mitarbeitenden"), or uses "richtet sich an", "is aimed at", "aimed at companies", "target group", "Zielgruppe", "ideal customer" or "Idealkunde". A size that is no bound of the profile ("a team of 300 people") is not refused by this check.

**The signature.** The model never signs (rule 10 stays). Settings gets a field, "Your name for the sign-off", kept only in this browser. Code puts it on its own line after the closing phrase of every AI draft and prepared draft, and in place of "[Your name]" / "[Ihr Name]" in the template. It is never part of a request to our server.

## 2. The cases for the owner's live check after the round

Five drafts, one run (Groq's free plan, `EMAIL_EVAL_GO=yes npm run eval:email`).

| # | Case id | Lead | Seller | Language |
| - | - | - | - | - |
| 1 | warehouse-en | Jane Sample, Head of Operations, Kestrel Sample Logistics, Hamburg, 201–500 | T2 Lagerlicht | English |
| 2 | warehouse-de | the same | T2 Lagerlicht | German |
| 3 | bakery-de | Max Muster, Geschäftsführer, Bäckerei Beispiel, Leipzig, 11–50 | T1 Kassenwerk | German |
| 4 | bakery-en | the same | T1 Kassenwerk | English |
| 5 | **coldchain-en (new)** | **Priya Sample, Head of Operations, Frostline Sample Cold Chain Ltd, Leeds, 201–500, started in role October 2026** | **T2 Lagerlicht** | English |

The new lead is new in role: against the fixed day of the demo (6 December 2026), October 2026 is within the three months before December. Its source is "demo", so the same fixed day applies. The model is therefore given `person.startedInRole: October 2026`.

Why T2 as the seller: of the five test businesses it is the only one whose profile asks for companies of 201–500 people in logistics and warehousing, with operations directors as buyers. T5 (fleet telematics) fits a cold-chain fleet in kind, but asks for companies of 1,001 people and more, so a company of 201–500 is outside its profile. The one thing that does not fit T2 is the country: its description names Germany, Austria and Switzerland, and the new lead is in the United Kingdom. This is on purpose small: the checks allow the countries the description names, and the new case tests the hook, not the geography. If the reviewer would rather have a case that fits in every point, say so; it costs one lead.

## 3. The bars, fixed now

5 drafts, one run. Run again only for a fault in our code, not because a draft was bad.

1. Our checks accept at least **4 of 5**.
2. The reviewer reads all 5: **none opens with filler**, and **none tells the person whom the seller targets**.
3. The new case **opens with the start in role as a plain fact**.
4. The reviewer would send at least **4 of 5** as written, with the signature added.

The bars are not changed after the run. A run that misses one is reported as missed.

## 4. BEFORE score, with no AI

The new checks run over the 33 kept prepared drafts (lib/demo/preparedDrafts.json) and the saved email answers (fixtures/groq). Taken 2026-12-07, on the code of the PF-35 merge plus the unused new functions. Each prepared draft was checked against its own demo input (its example's profile and description).

Today's checks (unchanged): **33 of 33 prepared drafts pass.** In fixtures/groq, the two good answers pass and the two bad ones are refused, as expected.

| New check | Prepared drafts it would refuse (of 33) | Which |
| - | - | - |
| Filler openings (the twelve new phrases) | **12** | "reaching out": Alex Sample, Astrid Test, Avery Test, Drew Sample, Erik Demo, Jamie Sample, Karin Sample, Morgan Test, Riya Sample, Rohan Test, Sofia Test, Vikram Sample (all English). "aligns with the responsibilities": Alex Sample as well. No other new phrase is in any of the 33. |
| The targeting sentence | **4** | Max Muster (German; "richtet sich an", and "200 bis 5 000 Mitarbeitenden", the sentence the reviewer found); Lena Beispiel (German; "mit 201-500 Mitarbeitenden"); Frankie Sample (English; "companies of 201-500 staff"); Riley Example (English; "mid-sized firms (501-1000 employees)"). |
| Either | **16** | No draft is in both lists. 17 of the 33 pass both. |

The saved email answers in fixtures/groq (4): **none** is refused by a new check; the two good ones stay accepted, and the two bad ones were already refused by today's checks.

What this says. Without any new instruction, half the kept drafts (16 of 33) would not be shown by the demo once the checks are wired: they would fall back to the template. That is the reviewer's finding, counted. The three-part check "`factsUsed` names the start in role when the draft uses it" has no BEFORE number: none of the 33 prepared drafts can mention a start in role, because they were written without the fact.

How the numbers were taken: a throwaway script in the session's scratch folder (not in the repo) read the file, built each draft's input with the code of lib/demo/prepared.ts, and called the new functions; the counts above are from its printout.

## 5. After the round

The AFTER numbers (which prepared drafts fall back to the template once the new checks are wired) are in docs/rounds/PF-36-REPORT.md. The live run of the five cases is the owner's, after the round, and the reviewer reads its five drafts against the bars of section 3.

## Live check 1 (not scored)

Added 2026-12-07 by Claude Code for the reviewer's round PF-37, from the round file. The owner ran `AI_ENABLED=true EMAIL_EVAL_GO=yes npm run eval:email` on PF-36's rules (request hash `e5e5a2e609`, model `openai/gpt-oss-120b`, the five cases of section 2). **Our checks accepted 0 of 5.** The bars of section 3 were not applied to this run: its cause was in our instruction text, and the plan's rule ("run again only for a fault in our code") counts the instruction text as ours, so the next run is the scored one.

| # | Case id | Result | Reason our checks gave |
| - | - | - | - |
| 1 | warehouse-en | refused | It does not start with a greeting. |
| 2 | warehouse-de | refused | It does not start with a greeting; it also used the word "retrofitet" (the round file's reading: the English-in-German check). |
| 3 | bakery-de | refused | It does not start with a greeting; it also claimed "integriert" (the round file's reading: the claims check). |
| 4 | bakery-en | refused | It does not start with a greeting. |
| 5 | coldchain-en | refused | It does not start with a greeting; it also ended with no closing phrase (no check of ours looked for one yet). |

- **The cause of "no greeting" in all five:** our rule 17 said "Begin with the reason to write …", and the model began there, before the greeting. The fault is in our wording. PF-37 replaces rules 17 and 18, adds rule 20 (the order: greeting, reason, offer, ask, closing phrase), and adds a code check for the closing phrase.
- **The hook worked:** coldchain-en's first sentence was the start in role as a plain fact, with its month and year.
- No draft is quoted here beyond these reasons.

## Live check 2 (scored)

Added 2026-12-07 by Claude Code for the reviewer's round PF-38, from the round file. The owner ran `AI_ENABLED=true EMAIL_EVAL_GO=yes npm run eval:email` on the approved rules 1 to 20 (request hash `44e02048dc`, `openai/gpt-oss-120b`, the five cases of section 2). This is the scored run: the plan's rule ("run again only for a fault in our code") allowed it after live check 1. **Our checks accepted 3 of 5, and the four bars of section 3 were missed.**

| Bar | Result |
| - | - |
| 1. Our checks accept at least 4 of 5 | **Missed**: 3 of 5. |
| 2. None opens with filler, none tells the person whom the seller targets | **Missed**: all three English drafts begin "I see you are …" or "I see you started …", which is a sentence about the writer (rule 18); bakery-en says "built for bakeries like yours" (rule 19). |
| 3. The new case opens with the start in role as a plain fact | **Missed**: coldchain-en opens with "I see you started …", not with the fact itself (rule 18). |
| 4. The reviewer would send at least 4 of 5 as written | **Missed**: none of the five. |

Why our checks refused two:
- warehouse-en: the closing phrase was not on its own line.
- bakery-de: it invented the word "Inhaber".

Also read by the reviewer: warehouse-de has wrong German ("Lagerlicht nachrüstet Lagerhäuser").

**What this says.** The rules work; the free model does not follow them well enough, above all in German. The bars are not changed. By the owner's choice (2026-12-07), one more try follows with a stronger writer (`anthropic/claude-haiku-5.5` through OpenRouter, for the email drafts only); it is live check 3. If it also misses, the template stays the default and the emails are closed as a known limit in the case study.

## Live check 3 (scored)

Added 2026-12-07 by Claude Code for the reviewer's round PF-39, from the round file. The owner ran `AI_ENABLED=true EMAIL_EVAL_GO=yes DRAFT_PROVIDER=openrouter DRAFT_MODEL=anthropic/claude-haiku-5.5 npm run eval:email` (request hash `58d82a2ba8`, `anthropic/claude-haiku-5.5` through OpenRouter, the five cases of section 2, $0.004 by OpenRouter's own count). **Our checks accepted 3 of 5. Bars 1 and 4 were missed; bars 2 and 3 were met.**

| Bar | Result |
| - | - |
| 1. Our checks accept at least 4 of 5 | **Missed**: 3 of 5. |
| 2. None opens with filler, none tells the person whom the seller targets | **Met**: no draft opens with filler or tells the person whom the seller targets. |
| 3. The new case opens with the start in role as a plain fact | **Met**: coldchain-en opens with the start in role as a plain fact. |
| 4. The reviewer would send at least 4 of 5 as written | **Missed**: the reviewer would send 2 as written (warehouse-de, bakery-en). warehouse-en's subject ends with a full stop, and one of its sentences is padding. |

Why our checks refused two:
- bakery-de and coldchain-en came back as one block with no line breaks, so the closing phrase was not on its own line.
- In coldchain-en the name check then also flagged "You", "Would" and "Kind", because the check reads a capital after a line break as a sentence start, and with no line breaks those words stood inside one line.

Also read by the reviewer: the German is correct now, and no English draft begins with a sentence about the writer.

**What this says.** The cause of the two refusals is ours: the instructions gave the order of the parts but never asked for a line per part, while our check needs the closing on its own line. The plan allows another run for a fault in our code. **The owner's decision (2026-12-07):** fix the layout in code (PF-39: the model answers in five parts, our code puts each on its own line; rules 1 and 20 reworded, approved by the owner in chat), then one last run, live check 4. The bars are not changed. If live check 4 misses any bar, the template stays the default, the emails are closed as a known limit in the case study, and there are no further tries.

## Live check 4 (scored)

Added 2026-12-07 by Claude Code for the reviewer's round PF-40, from the round file. The owner ran the last try with `DRAFT_PROVIDER=openrouter DRAFT_MODEL=anthropic/claude-haiku-5.5` (request hash `febc63678f`, five drafts, the model answering in five parts after PF-39, counted cost at most $0.0078). **Our checks accepted 4 of 5. All four bars were met.**

| Bar | Result |
| - | - |
| 1. Our checks accept at least 4 of 5 | **Met**: 4 of 5. warehouse-de was refused because its list of facts gave a value for `company.hqCity` that is not the record's; the email text itself was right. |
| 2. None opens with filler, none tells the person whom the seller targets | **Met**: none opens with filler, and none tells the person whom the seller targets. |
| 3. The new case opens with the start in role as a plain fact | **Met**: coldchain-en opens "You started as Head of Operations in October 2026." |
| 4. The reviewer would send at least 4 of 5 as written | **Met**: the reviewer would send 4 of 5 as written (warehouse-en, bakery-de, bakery-en, coldchain-en). |

Small weaknesses, flags and not failures: three drafts mention the seller's team size (it is in the seller's description, so it is allowed, but it adds little); bakery-en says "you oversee operations in food & beverages", the industry label as given; coldchain-en has one padding sentence ("this may be worth a look").

**What this says, and the decision (the reviewer, 2026-12-07).** The emails are closed as working. With `DRAFT_PROVIDER=openrouter` and `DRAFT_MODEL=anthropic/claude-haiku-5.5`, Haiku writes the drafts; the template stays the fallback and the default when nothing is set. The bars were not changed, and no instruction was tuned to a single result.
