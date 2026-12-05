# PF-18 report: the owner's run, better draft checks, the reviewer's read, the approved words

2026-12-05. Branch `pf-17-prepared-drafts` (pull request #16). Not merged. No AI or provider call by the builder. Every person and company in the drafts is invented.

## Results

- `npm run verify`: green (type check, lint 0 errors and 0 warnings, 1749 tests passed in 63 files, build). One more file holds only a skipped placeholder on the Mac (see "Left for the owner").
- `npm run e2e`: green, 95 passed, 5 skipped by design.
- The demo with the real drafts file, `npx playwright test -c playwright.filled.config.ts`: 20 passed (five examples, desktop and phone, light and dark). 33 prepared drafts shown, every other lead the template, a draft asked of the server only for those. Accessibility: no violation of any level on the pages scanned (one prepared and one template panel per example, and the two photographed drafts).
- Screenshots for the reviewer, not committed: e2e/screenshots/pf-18/ on the Mac, Alex Sample (English) and Max Muster (German), desktop and phone, light and dark.
- Instruction hashes: **none moved.** Email: sent `bc1431f8bf`, file `b937630c80`, eval request `7b874ff92b`. Profile: `e51de7b701` / `1070d2a3b4`.

## What changed in the checks

1. "designed for" and "built for" are no claim where the seller's description says whom the offer is for. As the round file was written this would have freed nothing: the demo descriptions all say "We sell … to …" and none says "for". Asked during the round, the owner decided that **"sell … to" counts too**.
2. Claims now include the other forms of "integrat…" and "automat…", and German "integrier…".
3. A draft must start with a greeting. New sentence, **DRAFT**: "It does not start with a greeting."
4. "5 000" and "5.000" are the same number as "5,000" and "5000".

The email test with its saved, invented answers, under the new checks (no call): 4 of 4 judged as expected (two accepted, two rejected). The four drafts of the last real run (rules 14 and 16) are judged as before: 3 accepted, the German warehouse draft rejected for "motion-sensing".

## The 48 drafts

40 pass the new checks, 8 do not. The reviewer keeps 33; all 33 pass. **No listed draft failed the checks.** Max Muster (German) passes: the German example's description names 200 and 5,000.

| Lead | Language | At the time | Now | Reviewer | Shown |
| - | - | - | - | - | - |
| Alex Sample | en | rejected | accepted | kept | yes |
| Taylor Example | en | rejected | accepted | kept | yes |
| Casey Demo | en | rejected | rejected | left out | no |
| Morgan Test | en | rejected | accepted | kept | yes |
| Riley Example | en | rejected | accepted | kept | yes |
| Drew Sample | en | rejected | accepted | kept | yes |
| Sam Sample | en | rejected | accepted | kept | yes |
| Charlie Test | en | rejected | accepted | kept | yes |
| Frankie Sample | en | rejected | accepted | kept | yes |
| Kit Example | en | rejected | accepted | left out | no |
| Rowan Test | en | rejected | accepted | kept | yes |
| Riya Sample | en | rejected | accepted | kept | yes |
| Priya Test | en | rejected | rejected | left out | no |
| Neha Example | en | rejected | rejected | left out | no |
| Anika Sample | en | rejected | accepted | kept | yes |
| Lars Exempel | en | rejected | accepted | kept | yes |
| Johan Exempel | en | rejected | rejected | left out | no |
| Jonas Muster | en | rejected | accepted | kept | yes |
| Max Muster | de | rejected | accepted | kept | yes |
| Leon Muster | de | rejected | rejected | left out | no |
| Jamie Sample | en | accepted | accepted | kept | yes |
| Avery Test | en | accepted | accepted | kept | yes |
| Jordan Example | en | accepted | accepted | kept | yes |
| Ellis Example | en | accepted | accepted | kept | yes |
| Harper Demo | en | accepted | accepted | left out | no |
| Arjun Example | en | accepted | accepted | left out | no |
| Vikram Sample | en | accepted | accepted | kept | yes |
| Karan Demo | en | accepted | accepted | left out | no |
| Rohan Test | en | accepted | accepted | kept | yes |
| Astrid Test | en | accepted | accepted | kept | yes |
| Nils Exempel | en | accepted | rejected | left out | no |
| Karin Sample | en | accepted | accepted | kept | yes |
| Sofia Test | en | accepted | accepted | kept | yes |
| Erik Demo | en | accepted | accepted | kept | yes |
| Linnea Sample | en | accepted | accepted | left out | no |
| Max Muster | en | accepted | accepted | kept | yes |
| Lena Beispiel | en | accepted | accepted | kept | yes |
| Tom Muster | en | accepted | accepted | kept | yes |
| Paula Beispiel | en | accepted | accepted | kept | yes |
| Sarah Beispiel | en | accepted | accepted | left out | no |
| Leon Muster | en | accepted | accepted | kept | yes |
| Emma Beispiel | en | accepted | accepted | kept | yes |
| Lena Beispiel | de | accepted | accepted | kept | yes |
| Tom Muster | de | accepted | accepted | kept | yes |
| Paula Beispiel | de | accepted | accepted | kept | yes |
| Jonas Muster | de | accepted | accepted | left out | no |
| Sarah Beispiel | de | accepted | rejected | left out | no |
| Emma Beispiel | de | accepted | rejected | left out | no |

Shown per example: United States 7 English; United Kingdom 6; India 4; Sweden 5; Germany 7 English and 4 German. Together 33.

## Approved sentences that changed (old and new)

**1. README, "What is real and what is demo"**
- Old: "**The public site is a demo.** It has no settings at all: you pick an example profile or fill one in yourself, the leads are invented, and the email draft is a template made by code."
- New: "**The public site is a demo.** It has no settings at all: you pick an example profile or fill one in yourself, and the leads are invented. An email draft there is either one the AI wrote in advance for that invented lead, labelled as such, or a template made by code."

**2. The line by "Draft first email"**
- Old: "Sends this lead's details and your description and buyers to Pipefinch's server, and to Groq if AI is on and your code is right."
- New: "A draft prepared in advance for an invented lead is shown without sending anything. Otherwise this sends the lead's details and your description and buyers to Pipefinch's server, and to Groq if AI is on and your code is right."

**3. /privacy, "The public demo"**
- Old: "… and one lead's details with your profile and description when you ask for an email draft."
- New: "… and one lead's details with your profile and description when you ask for an email draft that was not prepared in advance for an invented lead."

**4. /privacy, "Owner mode, with live features"**
- Old: "For an email draft, Groq receives the lead's name, …"
- New: "When the AI is asked for an email draft, Groq receives the lead's name, …" (the rest unchanged)

**5. /privacy, "What is kept"**
- Old: "Pipefinch's server stores no descriptions, profiles, leads or email drafts. …"
- New: "Pipefinch's server stores none of your descriptions, profiles, leads or email drafts. …" (the rest unchanged)

**6. Case study (still DRAFT as a whole), "The product today"**
- Old: "a first email in English or German (with AI off, a template made by code)."
- New: "a first email in English or German (with AI off, a template made by code, or for an invented demo lead a draft the AI wrote in advance, labelled as such)."

**7. Launch checklist**
- Old first line ended: "no email lookup, no AI."
- New: "no email lookup, no call to an AI."
- The ticked check of the template draft is now two lines: the ticked part about "why it fits" and "Find email", and a new **open** check for the prepared drafts.

**The label over a prepared draft** (was DRAFT)
- Old: "Prepared in advance by AI for this invented lead, and checked by code. No AI was used just now."
- New, APPROVED: "Prepared in advance by AI for this invented lead, checked by code, and reviewed before publishing. No AI was used just now." After it, as before: "The checks can miss things: read it before you use it."

The case study also got the line on the 48 drafts, and says that the earlier decision not to change the checks before the launch no longer holds. One README picture (the lead's panel) was taken again, with the new line under the button.

## Choices I made (say if any is wrong)

1. The German word "konzipiert" is freed by "for", "für" or "verkaufen … an", but not by the English "sell … to": you were asked only about the English phrases.
2. Any "to" after "sell" in the same sentence counts, so "We sell software to cut bills" would also free "designed for".
3. "automation" and "Automatisierung" are not claims: "industrial automation" is the name of an industry.
4. One expectation in an older test is reversed by your new rule: a description with "designed for large halls" now frees "built for", so that test uses another description. Two other older tests only got a greeting in their sample text.
5. A second browser run for the real drafts file was added (playwright.filled.config.ts), kept apart from `npm run e2e`.
6. Before committing your run's Terminal output to the public repository, I removed the Terminal prompt from its first and last line (your Mac's user and computer name, and the folder you typed the command in). Nothing the run printed changed.

## For the reviewer

- **Alex Sample's kept draft is one paragraph**: greeting, body and "Thank you." run together (see the screenshot). It resembles the reason Arjun Example's was left out. It is shown, as listed.
- Claude Code is now denied any command that sets `DEMO_DRAFTS_GO`. The round file speaks of "the other real-run switch" being denied, but the project's settings hold no rule for `ICP_EVAL_GO` or `EMAIL_EVAL_GO`. None was added; say if both should be.
- The new deny rule rests on the permissions page of Claude Code's documentation and a test of the rule; it was not tried live.
- Running the generator again adds drafts nobody has read; `npm run verify` then fails until they are read.

## Left for the owner

- Approve or change: "It does not start with a greeting."
- Merge pull request #16 once its checks are green, then do the new open check in docs/LAUNCH-CHECKLIST.md on the live address.
- Delete tests/pf18Temp.test.ts on the Mac: an empty leftover of temporary checks, not committed.
