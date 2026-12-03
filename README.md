# Pipefinch

A B2B sales workspace, in progress: describe your business, confirm an ideal-customer profile, search a lead database, see ranked leads with a checkable reason, and export a first email draft per lead. Emails are never sent automatically.

**State today:** the foundation only. The page shows invented demo data; no lead database or AI is called. Start with [docs/HANDOFF.md](docs/HANDOFF.md).

## Run it

```bash
npm install
npm run dev        # http://localhost:3000
npm run verify     # type check, lint, tests, build
npm run e2e:install && npm run e2e   # browser smoke test
```

Live data and AI are off by default. Variable names are listed in `.env.example`.
