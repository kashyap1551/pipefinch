# PF-8 — Looks like a CRM: app shell, leads table, simple colours; an international demo

The owner (2026-12-04): "keep the interface like any other CRM / Apollo-type tool, fonts similar, colours simple", and the demo should not be all German companies. PR #6 (PF-6c + PF-7N) is merged into main and main is live as the demo at pipefinch.vercel.app.

No real AI call, no provider call. The instruction texts, request hashes and the test businesses (T1 to T5, H1 to H3) stay exactly as they are.

## Before you start
- `git switch main` and `git pull --ff-only`, then `git switch -c pf-8-crm-ui`.
- Print one status line. Change files only with the Edit and Write tools; Bash only for the allow-listed commands.

## A. Look: like a familiar sales tool
- **Font:** Inter, self-hosted through `next/font/google` (downloaded at build time; the visitor's browser never calls Google). Base size 14px, line height about 1.5; headings 18 to 24px, semibold. Numbers in tables use tabular figures.
- **Colours (one set of tokens, light and dark):** white surfaces on a very light grey page, light grey borders, near-black text, mid-grey secondary text, and ONE accent colour, blue (around #2563EB), for primary buttons, links and the selected nav item. Fit badges: High green, Medium amber, Low grey, always with the word, never colour alone. No gradients, no decorative colours. WCAG AA for every text pair (keep the contrast test).
- **Density:** compact like a CRM: 8px spacing grid, 36px buttons and inputs, 40px table rows, 6px corner radius, thin borders, almost no shadows.

## B. App shell
- **Left sidebar** (about 232px; icons plus labels): Pipefinch name at the top; **Find leads** (/start), **Leads** (/results), **Saved lists** (/workspace), **Import CSV** (/import), **Settings** (new /settings: the CRM webhook address, the Light/Dark/System choice, "delete everything"); at the bottom **Privacy** and a small "Demo data" badge when data is off. The current page is highlighted in the accent.
- **Top bar** inside the app: the page title on the left; the page's main action on the right (for example "Find leads", "Export"). The theme choice moves to Settings (keep a small icon button in the top bar).
- **Phone:** the sidebar becomes a menu button that opens it as a drawer; everything stays usable at 390px wide.
- The landing page at `/` stays outside the shell (see E).

## C. Leads as a table
- `/results` shows the ranked leads as a **data table**: checkbox · Name (with job title under it) · Company · Industry · Size · Country · Fit badge. Sorted by fit (best first); clicking a column header sorts by it. Filters above the table: Fit (All, High, Medium, Low), Country, Industry (client-side only).
- **Row click opens a details panel on the right** (a drawer): person, company, "Why this fit" (each reason in plain words first, e.g. "Industry matches: logistics and supply chain", with the record field it rests on shown small and muted under it, so it stays checkable), LinkedIn link, "Find email", and "Draft first email" (EN/DE) with the draft shown in the panel.
- **Bulk action bar** when one or more rows are ticked: "N selected · Export CSV (HubSpot / Pipedrive) · Send to my CRM · Clear".
- The consent notes stay next to the buttons that send data, as one short muted line each with a "What is sent?" link to /privacy. No sentence is removed from /privacy.

## D. Find leads and Saved lists
- `/start`: a two-column page on desktop. Left: the description box, examples, "Industries you already know", "Fill it in myself", "Suggest my customer profile". Right: the profile form as compact cards. A sticky bottom bar: "Confirm profile and find leads". One column on a phone.
- `/workspace` ("Saved lists"): a table of saved profiles and lists (name, leads, saved on, actions: Open, Rename, Delete), drafts and the download log below.

## E. Landing page in the same style
- Like a familiar SaaS home page: headline and one line under it on the left, two buttons ("Try the demo", "View on GitHub", the public repo), and on the right a small static preview of the leads table built in HTML (not an image; invented rows). Then the three steps. Same font, colours and footer.

## F. An international demo
- Replace the demo examples and their invented leads with **five examples in five markets**: United States, United Kingdom, India, Sweden, Germany. Each example: a short business description, a fixed profile, and 8 invented leads spread over High, Medium and Low fit, with reasons.
- Names are neutral, clearly invented and fit the market, for example: US "Alex Sample, Sample Freight Inc.", UK "Jordan Example, Example Foods Ltd", India "Riya Sample, Demo Fintech Pvt Ltd", Sweden "Lars Exempel, Exempel Energi AB", Germany "Max Muster, Muster Maschinenbau GmbH". Only reserved example domains (example.com, example.org, example.net). No real people or companies.
- The default example shown first is the US one. The test businesses and their keys are NOT touched (they are eval data, not demo data).

## G. Words and checks
- All new labels are DRAFT (docs/WORDING.md), listed in the report.
- Update the browser tests for the new layout (keep their meaning; say which changed and why). Add tests for: sidebar navigation, table sort and filter, row → details panel, bulk bar, phone drawer, keyboard use of the table and drawer, axe 0 serious and 0 critical.
- Screenshots (desktop and phone, light and dark) of landing, Find leads, Leads with the panel open, Saved lists, Settings, Privacy under e2e/screenshots/pf-8/.

## H. Finish
- `npm run verify` and `npm run e2e` green. Commits "PF-8 <part>". Push `pf-8-crm-ui` with `-u` (asks; the owner is here).
- Report → docs/rounds/PF-8-REPORT.md: what changed, test counts, the DRAFT words, anything left.
