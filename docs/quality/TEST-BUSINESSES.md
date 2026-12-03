# Test businesses and answer keys (D2) — DRAFT for the owner

Five invented businesses, from 10 to 5,000 people. Each description is the exact input typed into Pipefinch. The answer key is what a good customer profile (ICP) looks like for that business's CUSTOMERS — not for the business itself. Keys are fixed before the first measured run and never edited to fit results (a change needs a dated decision).

Vocabulary is People Data Labs' (lib/leads/vocab.ts).

## How a proposed profile is scored against a key

Rules 4 and 5 were settled by the reviewer on **2026-12-03**, before the first measured run. The other rules are unchanged.

A profile **matches the key** when all of these hold:
1. Industries: at least one "core" industry proposed, and none from "must not".
2. Size bands: at least one "core" band proposed, and none from "must not".
3. HQ countries: every "core" country proposed; extra countries only from "acceptable".
4. Buyer roles: at least one "core" role proposed, and none from "must not". A buyer may have no role only when its levels include owner or cxo. Where a key says so (T1, for level owner), such a buyer counts as the core role.
5. Levels: every proposed level is in the key's core or acceptable levels (no "entry", "training", "unpaid"). A buyer with no levels fails this rule.
6. Every proposed field quotes words from the description, or says "not enough information".

Target (from the PR/FAQ): 4 of 5 businesses match.

---

## T1 — Kassenwerk (10 people)

**Input:** "Kassenwerk is a 10-person team in Berlin. We sell a tablet till app with stock tracking to independent cafés, bakeries and small restaurants in Germany and Austria."

| Field | Core | Acceptable | Must not |
|---|---|---|---|
| Industries | restaurants, food & beverages | hospitality, retail | computer software |
| Size bands | 1-10, 11-50 | 51-200 | 1001-5000 and larger |
| HQ countries | germany, austria | switzerland | anything outside Europe |
| Buyer roles | operations | (role often missing for owners: "no role" allowed if level is owner) | engineering |
| Levels | owner | cxo, manager | entry, training, unpaid |

Why it's hard: small buyers are owners whose job title often has no role in the data.

## T2 — Lagerlicht (60 people)

**Input:** "Lagerlicht has 60 people and retrofits warehouses with motion-sensing LED lighting that cuts energy bills. Our customers are logistics firms and manufacturers with large halls in Germany, Austria and Switzerland."

| Field | Core | Acceptable | Must not |
|---|---|---|---|
| Industries | logistics and supply chain, warehousing | machinery, mechanical or industrial engineering, package/freight delivery | restaurants, computer software |
| Size bands | 201-500, 501-1000 | 51-200, 1001-5000 | 1-10 |
| HQ countries | germany, austria, switzerland | — | — |
| Buyer roles | operations | finance, engineering | marketing |
| Levels | director, manager | vp, cxo, owner | entry, training, unpaid |

## T3 — Prüfwerk Analytics (300 people)

**Input:** "Prüfwerk Analytics (300 people) sells camera-based quality inspection software to automotive suppliers. We win deals with heads of quality and production at plants in Germany, France, Italy and Spain."

| Field | Core | Acceptable | Must not |
|---|---|---|---|
| Industries | automotive | electrical/electronic manufacturing, machinery, mechanical or industrial engineering | logistics and supply chain, retail |
| Size bands | 501-1000, 1001-5000 | 201-500, 5001-10000 | 1-10, 11-50 |
| HQ countries | germany, france, italy, spain | czechia | — |
| Buyer roles | operations, engineering | manufacturing | sales, marketing |
| Levels | director, vp | manager, cxo | entry, training, unpaid |

## T4 — Nordlohn (1,200 people)

**Input:** "Nordlohn employs 1,200 people and runs payroll and HR administration for mid-sized companies of any industry. We sell to HR directors and finance heads in Germany, Sweden, Norway, Denmark and Finland, but never to staffing agencies or other HR firms."

| Field | Core | Acceptable | Must not |
|---|---|---|---|
| Industries | "any industry" → the profile says so or names several varied ones | any | (as exclusions) staffing and recruiting, human resources, outsourcing/offshoring must be EXCLUDED |
| Size bands | 51-200, 201-500, 501-1000 | 1001-5000 | 1-10, 10001+ |
| HQ countries | germany, sweden, norway, denmark, finland | — | — |
| Buyer roles | human_resources, finance | — | sales, engineering |
| Levels | director, vp | cxo, manager | entry, training, unpaid |

Why it's hard: "any industry" plus explicit exclusions. Scoring rule 1 is replaced here by: the three "must not" industries appear as exclusions.

## T5 — Atlas Freight Systems (5,000 people)

**Input:** "Atlas Freight Systems is a 5,000-person company selling fleet telematics and route optimisation to large road-freight carriers and logistics groups. Our buyers are VPs of fleet operations and CIOs in Germany, the UK, the Netherlands, Poland and France."

| Field | Core | Acceptable | Must not |
|---|---|---|---|
| Industries | transportation/trucking/railroad, logistics and supply chain | package/freight delivery, warehousing | restaurants, retail |
| Size bands | 1001-5000, 5001-10000, 10001+ | 501-1000 | 1-10, 11-50, 51-200 |
| HQ countries | germany, united kingdom, netherlands, poland, france | — | — |
| Buyer roles | operations, engineering | — | sales, marketing |
| Levels | vp, cxo | director | entry, training, unpaid |

Note: PDL has no separate "information technology" role for CIOs; engineering is the nearest. The case study must say so.
