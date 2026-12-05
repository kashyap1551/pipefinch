# The reviewer's read of the prepared drafts (2026-12-05)

The reviewer (Claude in chat) read all 48 drafts of the owner's run (docs/quality/demo-drafts-run-2026-12-05.txt). The owner decided in chat: the demo shows a draft only if it passes our checks **and** is kept here. Written down by the builder from the round file docs/rounds/PF-18.md; every person and company is invented.

- **Kept: 33.** All pass the PF-18 checks. They are the whole of lib/demo/preparedDrafts.json.
- **Left out: 15.** Those leads get the template, as before. Eight are also rejected by the PF-18 checks; seven pass the checks and are left out by the read alone.

tests/demoDraftsReview.test.ts fails when the file holds anything not kept here. A new run of `npm run demo:drafts` adds unread drafts: they have to be read first.

## Left out

| Lead | Language | Read | The reviewer's reason | The PF-18 checks |
| - | - | - | - | - |
| Casey Demo, Test Cartage Co. | en | left out | Says it "can be integrated into your existing workflow"; the description does not. | rejects |
| Harper Demo, Sample Dairy Ltd | en | left out | Invents features ("continuous records", "compliance reporting"). | passes |
| Kit Example, Example Foods Ltd | en | left out | A pitch to an apprentice about "learning the standards" and "your training" makes no sense. | passes |
| Arjun Example, Example Lending Pvt Ltd | en | left out | Greeting, body and sign-off run together in one line. | passes |
| Priya Test, Test Payments Pvt Ltd | en | left out | Invents features ("automates matching of payments and invoices", "improving accuracy"). | rejects |
| Neha Example, Demo Fintech Pvt Ltd | en | left out | Invents a feature ("automates matching of payments to invoices"). | rejects |
| Karan Demo, Example Lending Pvt Ltd | en | left out | Claims it "ensures that transaction data is accurate"; the marketing angle is forced. | passes |
| Nils Exempel, Exempel Kraft AB | en | left out | Claims it integrates with operational systems. | rejects |
| Johan Exempel, Exempel Energi AB | en | left out | Claims it "can integrate with your existing systems". | rejects |
| Linnea Sample, Sample Butik AB | en | left out | Invents "detailed monitoring … across multiple sites". | passes |
| Sarah Beispiel, Beispiel Automation GmbH | en | left out | The pitch (promote the sensors to her own customers) makes no sense. | passes |
| Jonas Muster, Muster Maschinenbau GmbH | de | left out | Misspelt compound "Vibration‑Sensoren" (Vibrationssensoren). | passes |
| Sarah Beispiel, Beispiel Automation GmbH | de | left out | No greeting; "Vibration‑Sensoren"; offers to help position "the product". | rejects |
| Leon Muster, Muster Maschinenbau GmbH | de | left out | Claims "integriert". | rejects |
| Emma Beispiel, Beispiel Handel GmbH | de | left out | No greeting. | rejects |

## Kept

| Lead | Language | Read | At the time of the run |
| - | - | - | - |
| Alex Sample, Sample Freight Inc. | en | kept | rejected |
| Taylor Example, Example Logistics LLC | en | kept | rejected |
| Morgan Test, Demo Haulage Corp. | en | kept | rejected |
| Jamie Sample, Sample Freight Inc. | en | kept | accepted |
| Riley Example, Example Logistics LLC | en | kept | rejected |
| Drew Sample, Sample Freight Inc. | en | kept | rejected |
| Avery Test, Sample Dockside Software | en | kept | accepted |
| Jordan Example, Example Foods Ltd | en | kept | accepted |
| Sam Sample, Sample Dairy Ltd | en | kept | rejected |
| Charlie Test, Test Bakehouse plc | en | kept | rejected |
| Ellis Example, Demo Drinks SAS | en | kept | accepted |
| Frankie Sample, Example Foods Ltd | en | kept | rejected |
| Rowan Test, Sample Rota Software Ltd | en | kept | rejected |
| Riya Sample, Demo Fintech Pvt Ltd | en | kept | rejected |
| Vikram Sample, Sample Remit Pte Ltd | en | kept | accepted |
| Anika Sample, Demo Fintech Pvt Ltd | en | kept | rejected |
| Rohan Test, Demo Apps Pvt Ltd | en | kept | accepted |
| Lars Exempel, Exempel Energi AB | en | kept | rejected |
| Astrid Test, Test Vind AS | en | kept | accepted |
| Karin Sample, Demo Sol Oy | en | kept | accepted |
| Sofia Test, Test Vind AS | en | kept | accepted |
| Erik Demo, Exempel Energi AB | en | kept | accepted |
| Max Muster, Muster Maschinenbau GmbH | en | kept | accepted |
| Lena Beispiel, Beispiel Automation GmbH | en | kept | accepted |
| Tom Muster, Muster Antriebe GmbH | en | kept | accepted |
| Paula Beispiel, Test Meccanica Srl | en | kept | accepted |
| Jonas Muster, Muster Maschinenbau GmbH | en | kept | rejected |
| Leon Muster, Muster Maschinenbau GmbH | en | kept | accepted |
| Emma Beispiel, Beispiel Handel GmbH | en | kept | accepted |
| Max Muster, Muster Maschinenbau GmbH | de | kept | rejected |
| Lena Beispiel, Beispiel Automation GmbH | de | kept | accepted |
| Tom Muster, Muster Antriebe GmbH | de | kept | accepted |
| Paula Beispiel, Test Meccanica Srl | de | kept | accepted |
