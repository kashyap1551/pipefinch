# Pipefinch

A B2B sales workspace, in progress: describe your business, confirm an ideal-customer profile, search a lead database, see ranked leads with a checkable reason, and export a first email draft per lead. Emails are never sent automatically.

**State today:** the home page ranks invented leads. `/profile` turns a short business description into a customer profile you confirm, then ranks invented leads against it; there you pick leads, look up a work email (invented for demo leads), draft a first email and download CSV. `/import` ranks your own CSV file in the browser. AI and live data are off unless switched on; no lead database, email service or AI has ever been called. Start with [docs/HANDOFF.md](docs/HANDOFF.md).

## Run it

```bash
npm install
npm run dev        # http://localhost:3000
npm run verify     # type check, lint, tests, build
npm run e2e:install && npm run e2e   # browser smoke test
npm run eval:icp -- --dry            # scores saved, invented AI answers; no call
npm run eval:email -- --dry          # the same for email drafts
```

Live data and AI are off by default. Variable names are listed in `.env.example`.

## Where live data may run

The public deployment is **demo only**: `DATA_ENABLED` stays off there. Live data runs only on the owner's own machine, with `npm run dev` and the settings in `.env.local`.

- `AI_DAILY_CALL_CAP` (default 20): how many AI calls our own key may make in a day.
- `OWN_KEYS_ENABLED` (off unless exactly `true`): a user's own provider key is accepted only when this and `DATA_ENABLED` are both on.
- `PIPEFINCH_ACCESS_CODE`: needed for the shared keys. Use a long random code, at least 24 characters; the server does not start with a shorter one. `openssl rand -base64 32` makes a suitable one.
