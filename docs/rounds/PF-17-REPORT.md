# PF-17 report: prepared AI drafts for the demo leads (generator and panel; the file is still empty)

2026-12-05. Branch `pf-17-prepared-drafts`, made from `main` at 7ad1f3b (PR #15, PF-16, was already merged). Not merged. No AI or provider call. The email instruction text and its hashes did not change.

## Results

- `npm run verify`: green (type check, lint 0 errors and 0 warnings, 1649 tests in 62 files, build).
- `npm run e2e`: green, 95 passed, 5 skipped by design. The new browser test shows a prepared draft and its label on desktop and phone, light and dark, with no accessibility violation.
- The live demo does not change: the drafts file is empty, and a normal build was looked at to hold none.

## The command for the owner

In your own terminal:

```
cd ~/Desktop/pipefinch && git switch pf-17-prepared-drafts && AI_ENABLED=true DEMO_DRAFTS_GO=yes npm run demo:drafts
```

(After merging, `main` works too. Without the two switches, `npm run demo:drafts` only says what it would do.)

- **48 calls:** English for all 40 demo leads, German for the 8 leads of the German example.
- **Expected run time: about 26 to 52 minutes**, plus any wait the AI service asks for. This is an estimate: how many tokens one of these calls uses has not been measured.
- It prints each result as it comes, a rejected draft in full with its reasons, and at the end a table, the totals and every accepted draft. **Paste the whole output to the reviewer.**
- It writes lib/demo/preparedDrafts.json after each accepted draft. Leave that change uncommitted for the next round.
- You may stop it (Control and C) and start it again: drafts in the file are not asked for again. Rejected and missing ones are asked again; a rejected one will likely come out the same.
- It uses the key and model of your local settings file, like the email eval. The daily call cap does not apply to it.
- If it stops over the day's tokens (200,000), run it again the next day. Other runs of the same day use the same allowance.

## What was built

- **The generator** (`npm run demo:drafts`): each call goes the way of the app's own draft request. A test sends the same lead both ways against a stand-in and finds the two requests identical.
- **The panel:** for a demo lead with a prepared draft in the chosen language, "Draft first email" shows it with no request and no access code, under the new label (DRAFT): "Prepared in advance by AI for this invented lead, and checked by code. No AI was used just now. The checks can miss things: read it before you use it." (the last sentence is already approved). The "never sends emails" note stays. In every other case nothing changed.
- A stored draft that today's checks reject is not shown, and a test fails on it.
- **Browser tests** use two drafts written by hand (fixtures/demo/preparedDrafts.json), which say in their own text that they are test drafts. Only the browser tests' build shows them.

## Decide: choices I made

1. **Narrower than the round's words:** a prepared draft is shown only while the list's description is the example's own. A visitor who types their own business, or changes the example's text, gets the template as before, because the stored draft would sell the example's product as theirs. If you want it shown regardless, say so; it is a one-line change.
2. On your own computer, a demo lead with a prepared draft no longer asks the AI, even with the access code.
3. A prepared draft is saved in "Saved lists" like any draft, with the same label.
4. If the AI service asks to wait more than ten minutes, the run stops instead of waiting.

## Not certain

- **Groq's free limits:** the rate-limits page, read on 2026-12-05, showed 30 requests and 8,000 tokens a minute, 1,000 requests and 200,000 tokens a day for `openai/gpt-oss-120b`, and calls them Developer plan limits. I found no free plan table. The run keeps to these numbers; if yours are lower, it will meet "429", wait and, if that goes on, stop. Your account's Limits page on console.groq.com has the real ones.
- Read every accepted draft before it goes live: the checks do not judge quality and have known gaps (docs/CASE-STUDY.md).

## D. Sentences that stop being fully true once drafts are shown (all proposals DRAFT; nothing changed yet)

Approve or change them in chat before the drafts go live.

**1. README.md, "What is real and what is demo"**
- Now: "**The public site is a demo.** It has no settings at all: you pick an example profile or fill one in yourself, the leads are invented, and the email draft is a template made by code."
- Proposed: "**The public site is a demo.** It has no settings at all: you pick an example profile or fill one in yourself, and the leads are invented. An email draft there is either one the AI wrote in advance for that invented lead, labelled as such, or a template made by code."

**2. The line by "Draft first email" (every lead's panel)**
- Now: "Sends this lead's details and your description and buyers to Pipefinch's server, and to Groq if AI is on and your code is right."
- Proposed: "A draft prepared in advance for an invented lead is shown without sending anything. Otherwise this sends the lead's details and your description and buyers to Pipefinch's server, and to Groq if AI is on and your code is right."

**3. /privacy, "The public demo"**
- Now: "Some buttons send what you typed to Pipefinch's own server, which answers and does not store it: your business description when you ask for a profile, the confirmed profile when you rank leads, and one lead's details with your profile and description when you ask for an email draft."
- Proposed: "Some buttons send what you typed to Pipefinch's own server, which answers and does not store it: your business description when you ask for a profile, the confirmed profile when you rank leads, and one lead's details with your profile and description when you ask for an email draft that was not prepared in advance for an invented lead."

**4. /privacy, "Owner mode, with live features"**
- Now: "For an email draft, Groq receives the lead's name, job title, role, level, company name, company size, industry and headquarters, with your business description, your buyers and the language. Pipefinch's instructions to the AI go with each request."
- Proposed: "When the AI is asked for an email draft, Groq receives the lead's name, job title, role, level, company name, company size, industry and headquarters, with your business description, your buyers and the language. Pipefinch's instructions to the AI go with each request."

**5. /privacy, "What is kept"** (a borderline case: the prepared drafts are part of the site)
- Now: "Pipefinch's server stores no descriptions, profiles, leads or email drafts. It keeps today's count of live calls in its memory, to hold daily limits."
- Proposed: "Pipefinch's server stores none of your descriptions, profiles, leads or email drafts. It keeps today's count of live calls in its memory, to hold daily limits."

**6. docs/CASE-STUDY.md (still DRAFT), "The product today"**
- Now: "a first email in English or German (with AI off, a template made by code)."
- Proposed: "a first email in English or German (with AI off, a template made by code, or for an invented demo lead a draft the AI wrote in advance, labelled as such)."

**7. docs/LAUNCH-CHECKLIST.md, first line** (for you, not for visitors)
- Now: "The public copy of Pipefinch is a **demo**: invented people and companies, no live search, no email lookup, no AI."
- Proposed: "The public copy of Pipefinch is a **demo**: invented people and companies, no live search, no email lookup, no call to an AI."
- The ticked check there, "'Draft first email' says the draft is a template and AI is switched off", records what was seen. After the drafts are live it needs a new check.

Still true as they are: "The demo calls no AI and no lead database." (README) and "AI and live lead search are switched off. No lead database, email service or AI is called." (/privacy).
