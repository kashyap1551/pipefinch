# The reviewer's read of the 32 new prepared drafts (2026-12-07)

The reviewer (Claude in chat) read the 32 drafts of the owner's run of `npm run demo:drafts -- --redo-all` on 2026-12-07 (Claude Haiku through OpenRouter; the drafts as the run printed them are in fixtures/demo/redoRun-2026-12-07.json). Written down by the builder from the PF-43 round file, part A2.

- **Send as written: 12.** **Small flaw, fine for the demo: 11.** Together the **23** that the demo shows (`reviewed: true` in lib/demo/preparedDrafts.json).
- **No: 9**, all for one reason: the offer tells the person whom the seller sells to (rule 19). Our checks of the day caught only numbers and a few phrases; since PF-43 the offer part is checked (lib/email/draftOffer.ts) and refuses all nine. They stay in the file marked `reviewed: false`; the demo shows the template for those leads.
- **Frankie Sample, Example Foods Ltd (en)** was refused by the checks of the run itself (for "50" and "500"). Its old draft of 2026-12-05 stays in the file, and today's checks refuse it too: the template.

tests/demoDraftsReview.test.ts (part F) holds the file to this list.

| Lead | Language | Read | The reviewer's reason |
| - | - | - | - |
| Astrid Test, Test Vind AS | en | send as written | — |
| Avery Test, Sample Dockside Software | en | send as written | — |
| Erik Demo, Exempel Energi AB | en | send as written | — |
| Jordan Example, Example Foods Ltd | en | send as written | — |
| Lena Beispiel, Beispiel Automation GmbH | en | send as written | — |
| Max Muster, Muster Maschinenbau GmbH | de | send as written | — |
| Paula Beispiel, Test Meccanica Srl | de | send as written | — |
| Riley Example, Example Logistics LLC | en | send as written | — |
| Rowan Test, Sample Rota Software Ltd | en | send as written | — |
| Sam Sample, Sample Dairy Ltd | en | send as written | — |
| Taylor Example, Example Logistics LLC | en | send as written | — |
| Tom Muster, Muster Antriebe GmbH | de | send as written | — |
| Drew Sample, Sample Freight Inc. | en | small flaw | The industry label, and a circular offer. |
| Jonas Muster, Muster Maschinenbau GmbH | en | small flaw | The job title used as a department. |
| Karin Sample, Demo Sol Oy | en | small flaw | The label "renewables & environment". |
| Lars Exempel, Exempel Energi AB | en | small flaw | A weak first sentence. |
| Lena Beispiel, Beispiel Automation GmbH | de | small flaw | "die Maschinen … warnen" says the sensors warn the machines. |
| Morgan Test, Demo Haulage Corp. | en | small flaw | The industry label with slashes. |
| Paula Beispiel, Test Meccanica Srl | en | small flaw | "a machinery company like". |
| Riya Sample, Demo Fintech Pvt Ltd | en | small flaw | "companies like". |
| Rohan Test, Demo Apps Pvt Ltd | en | small flaw | A dangling "As …". |
| Sofia Test, Test Vind AS | en | small flaw | The label, and a weak first sentence. |
| Vikram Sample, Sample Remit Pte Ltd | en | small flaw | An awkward first sentence. |
| Alex Sample, Sample Freight Inc. | en | no | The offer tells the person whom the seller sells to (rule 19): "to mid-sized trucking and logistics companies in the United States". |
| Anika Sample, Demo Fintech Pvt Ltd | en | no | The offer tells the person whom the seller sells to (rule 19): "built for fintech firms and lenders". |
| Charlie Test, Test Bakehouse plc | en | no | The offer tells the person whom the seller sells to (rule 19): "for food producers and drink makers in the United Kingdom and Ireland". |
| Ellis Example, Demo Drinks SAS | en | no | The offer tells the person whom the seller sells to (rule 19): "for food producers and drink makers". |
| Emma Beispiel, Beispiel Handel GmbH | en | no | The offer tells the person whom the seller sells to (rule 19): "built for machinery and industrial automation". |
| Jamie Sample, Sample Freight Inc. | en | no | The offer tells the person whom the seller sells to (rule 19): "for mid-sized trucking and logistics companies in the United States". |
| Leon Muster, Muster Maschinenbau GmbH | en | no | The offer tells the person whom the seller sells to (rule 19): "built for machinery and industrial automation". |
| Max Muster, Muster Maschinenbau GmbH | en | no | The offer tells the person whom the seller sells to (rule 19): "built for machinery and industrial automation companies". |
| Tom Muster, Muster Antriebe GmbH | en | no | The offer tells the person whom the seller sells to (rule 19): "for machinery and industrial automation companies". |

## The 10 drafts of the `--redo-refused` run (2026-12-07)

The owner's run of `npm run demo:drafts -- --redo-refused` (2026-12-07, Claude Haiku through OpenRouter): 10 calls, **6 drafts replaced, 4 refused again**. The reviewer read each of the 6 new drafts in full, as it is in lib/demo/preparedDrafts.json; they are saved as printed in fixtures/demo/redoRefused-2026-12-07.json. fixtures/demo/redoRun-2026-12-07.json stays what the reviewer read above. Written down by the builder from the PF-44 round file, part A.

- **Send as written: 1.** **Small flaw, fine for the demo: 5.** Together the **6** that the demo now shows (`reviewed: true`). With the 23 above, **the demo shows 29 of the 33** prepared drafts.
- **Refused again: 4**, rightly: three name whom the seller sells to, and Max Muster's names the lead's company size as a number. They keep the template and the mark `redoneRefused`, `reviewed: false`. **No more asks for them: the demo drafts are closed** (the reviewer's decision).

| Lead | Language | Read | The reviewer's reason |
| - | - | - | - |
| Leon Muster, Muster Maschinenbau GmbH | en | send as written | — |
| Alex Sample, Sample Freight Inc. | en | small flaw | The industry label with slashes. |
| Anika Sample, Demo Fintech Pvt Ltd | en | small flaw | A general first sentence, and "more easily". |
| Charlie Test, Test Bakehouse plc | en | small flaw | "Your work sits within food production", and the seller's staff count adds little. |
| Frankie Sample, Example Foods Ltd | en | small flaw | The job title used as a phrase ("As Operations, Cold Rooms at …"). |
| Tom Muster, Muster Antriebe GmbH | en | small flaw | "A machinery company like". |
| Ellis Example, Demo Drinks SAS | en | refused again | The offer tells the person whom the seller sells to. |
| Emma Beispiel, Beispiel Handel GmbH | en | refused again | The offer tells the person whom the seller sells to. |
| Jamie Sample, Sample Freight Inc. | en | refused again | The offer tells the person whom the seller sells to. |
| Max Muster, Muster Maschinenbau GmbH | en | refused again | The draft names the lead's company size as a number. |
