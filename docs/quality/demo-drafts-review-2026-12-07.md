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
