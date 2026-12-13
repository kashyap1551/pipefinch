# Monitoring

How to see whether Pipefinch is working and what it costs. There is no database and no usage page.

## Where to look

### 1. Vercel's Logs: for a fault that just happened

In Vercel, open the Pipefinch project, then **Logs**, and search for `"event":"call"`. The free (Hobby) plan keeps these lines for **1 hour only**.

There is one line for each call to an outside service:

| Field | What it says |
| - | - |
| `route` | which part of the site asked |
| `provider` | which service |
| `ok`, `status` | whether the service answered, and its number: 200 is fine, 401 a wrong key, 402 or 429 usually a used-up allowance or too many requests, 500 and above the service's own fault; empty when no answer came |
| `ms` | how long it took, in thousandths of a second |
| `model`, `promptHash` | for AI: the model, and a short code that changes when our instruction text changes |
| `tokensIn`, `tokensOut`, `costEstimateCents` | for AI: tokens used, and the cost in US cents at list price (on a free plan nothing is billed) |
| `results` | for a data service: how many records came back; 0 means nobody matched. For `provider` "website" (company research): how many pages were read |
| `step`, `promptVersion`, `costUsd` | for AI: which job asked (profile, draft, research, brief), the version of its instructions, and the cost in US dollars at list price |

Good to know:

- `ok: true` on an AI line means the service answered. Our checks may still have refused what it wrote.
- If the AI library sends a failed request again, each try has its own line.
- Hunter gets two lines for some email searches: a free check of what is left (`results` empty), then the search.
- A failed AI call also writes a second line that starts "AI call failed" and says why.
- If a part of the site breaks for a reason of our own, one line says `"event":"route_error"` with the part, the kind of error and the file and line (PF-61). It never holds what was sent.
- Commands you run yourself in the Terminal print the same lines there. They are not on Vercel.

### 2. The four dashboards: the lasting record of use and cost

| Service | Where | What it shows |
| - | - | - |
| Groq | console.groq.com → Dashboard → Usage | API calls, tokens, spend |
| OpenRouter | openrouter.ai/activity | requests, tokens, spend |
| Anthropic (only if `AI_PROVIDER=anthropic`) | platform.claude.com, the Usage page | tokens and spend |
| People Data Labs | dashboard.peopledatalabs.com/usage | credits used and left; calls that found something, found nothing, or failed |
| Hunter | hunter.io, your account's usage page or dashboard | credits used and left |

## Once a week (the owner)

1. Read the four dashboards and add one dated line at the end of this file. Numbers only: no name, company or address of any lead.
2. Open the emails with the subject "Pipefinch: this is wrong". Turn each into one line for the reviewer: what was chosen, the position, the reason codes, and the note in your own words. **Do not copy a name or an email address** into that line or into this file: this repository is public.

## Before changing an instruction text or a model

Run both on the saved answers first. They call nobody and cost nothing:

```
npm run eval:icp -- --dry
npm run eval:email -- --dry
```

Only then your own live run. The dry run shows that our checks still work. It cannot show that a new text or model is better, because the saved answers do not change: only the live run shows that.

## Weekly numbers

| Date | Groq (calls, tokens, spend) | OpenRouter (requests, tokens, spend) | People Data Labs (used, left) | Hunter (used, left) |
| - | - | - | - | - |
