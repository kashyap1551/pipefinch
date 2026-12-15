# PF-80 report: how it works, drawn

Branch `pf-80-diagram`, stacked on `pf-79-quality`. Pushed, not merged. No paid call and no AI call by the app.

## What was done

README.md has a diagram under "How it works" (a Mermaid block, which GitHub draws). It follows one lead from the profile to the email:

1. You describe your business → **AI proposes a profile (Groq)** → **code check:** a field that does not quote your words stays empty → you confirm.
2. **Code** ranks the leads, each reason naming a field of the lead record → you pick a lead.
3. Research branch: **code** reads up to 5 public pages → **AI finds reasons to call (Claude Sonnet)** → **code check:** each quote stands word for word on its page → **AI writes the call brief (Claude Sonnet)** → **code check:** quotes, names and numbers match, what fails is not shown. The **fit score** (1 to 10) is plain code.
4. Email branch: **AI drafts a first email (Groq, or Claude Haiku)** → **code check:** length, names and numbers against the record and your words → passes, or **code writes a template instead** → you read, copy and send it yourself.

Yellow boxes are AI, green boxes are code that checks it, the rest is plain code or you. The words "AI", "Code check" and "Code" are in each box too, so colour is not the only sign.

The old four bullets under "How it works" are gone (the diagram says the same); the line about the work-email lookup, the CSV, the webhook and "Pipefinch never sends an email itself" stays. The README is 88 lines (limit 120).

## Two things worth knowing

- **The email draft does not use the research.** It takes the lead record, the profile and your description. The diagram shows two separate branches and does not join them.
- **The fit score is shown only with the research**, so it sits in the research branch.

## Checks

- Drawn once in a headless browser with Mermaid 11 (public script from jsdelivr; the diagram text stayed on this computer): valid, readable, no overlap. **GitHub's own Mermaid version was not tested**, so look at the README on GitHub once. If a box looks wrong there, the text above is simple (no click actions, icons or plugins).
- GitHub's page confirms Mermaid in Markdown files: https://docs.github.com/en/get-started/writing-on-github/working-with-advanced-formatting/creating-diagrams
- `npm run verify` green (2,847 tests). The browser tests that read the README (readme, showcase) pass. The full browser suite was not repeated: only README and docs changed since PF-79's full run.

## For Chinmay

- Look at the diagram on GitHub, and read its words (16 boxes and the sentence above it): DRAFT in docs/WORDS-TO-APPROVE.md and docs/WORDING.md, section PF-80.
- Check the model names in the boxes are what you want visitors to see.
