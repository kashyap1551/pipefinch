import type { Lead } from "../leads/types";
import type { ExampleId } from "./examples";
import { company, people } from "./leads";

// INVENTED DATA. None of these people or companies exist. Surnames and company names are built on words for "example",
// "sample", "demo" or "test", and every web address is on a reserved example domain. Never put a real person here.
//
// Eight leads for each of the five examples (one market each), made so that against the example's fixed profile two are High,
// three Medium and three Low (pinned in tests/exampleLeads.test.ts). In each set:
// - one person's company has its headquarters outside the profile's countries (PF-68: their job titles no longer name a country, except
//   two that the prepared email drafts quote);
// - one record states no role and no level, so both are read from the job title;
// - one Low fit has no profile address, so the panel is also seen without "Open on LinkedIn".
// PF-35: the record without a role and a level, a High fit in each market, started in October or November 2026, so that "New in role"
// shows. The demo measures start dates from a fixed day, 6 December 2026 (lib/ranking/rank.ts, DEMO_DAY).

// United States.
const freight = company("Sample Freight Inc.", "samplefreight.example.com", "201-500", "transportation/trucking/railroad", "united states", "columbus");
const logistics = company("Example Logistics LLC", "examplelogistics.example.net", "501-1000", "logistics and supply chain", "united states", "memphis");
const cartage = company("Test Cartage Co.", "testcartage.example.org", "1001-5000", "transportation/trucking/railroad", "united states", "dallas");
const haulage = company("Demo Haulage Corp.", "demohaulage.example.com", "201-500", "transportation/trucking/railroad", "canada", "winnipeg");
const dockside = company("Sample Dockside Software", "dockside.example.net", "11-50", "computer software", "united states", "austin");

// United Kingdom.
const foods = company("Example Foods Ltd", "examplefoods.example.com", "201-500", "food production", "united kingdom", "manchester");
const dairy = company("Sample Dairy Ltd", "sampledairy.example.net", "51-200", "food & beverages", "ireland", "cork");
const bakehouse = company("Test Bakehouse plc", "testbakehouse.example.org", "1001-5000", "food production", "united kingdom", "bristol");
const drinks = company("Demo Drinks SAS", "demodrinks.example.com", "201-500", "food & beverages", "france", "rennes");
const rota = company("Sample Rota Software Ltd", "samplerota.example.net", "11-50", "computer software", "united kingdom", "york");

// India.
const fintech = company("Demo Fintech Pvt Ltd", "demofintech.example.com", "201-500", "financial services", "india", "bengaluru");
const lending = company("Example Lending Pvt Ltd", "examplelending.example.net", "501-1000", "banking", "india", "mumbai");
const payments = company("Test Payments Pvt Ltd", "testpayments.example.org", "51-200", "financial services", "india", "pune");
const remit = company("Sample Remit Pte Ltd", "sampleremit.example.com", "201-500", "financial services", "singapore", "singapore");
const apps = company("Demo Apps Pvt Ltd", "demoapps.example.net", "11-50", "computer software", "india", "hyderabad");

// Sweden and Norway.
const energi = company("Exempel Energi AB", "exempelenergi.example.com", "201-500", "utilities", "sweden", "gothenburg");
const vind = company("Test Vind AS", "testvind.example.net", "51-200", "renewables & environment", "norway", "bergen");
const kraft = company("Exempel Kraft AB", "exempelkraft.example.org", "1001-5000", "utilities", "sweden", "umeå");
const sol = company("Demo Sol Oy", "demosol.example.com", "201-500", "renewables & environment", "finland", "turku");
const butik = company("Sample Butik AB", "samplebutik.example.net", "11-50", "retail", "sweden", "malmö");

// Germany and Austria.
const maschinenbau = company("Muster Maschinenbau GmbH", "mustermaschinenbau.example.com", "501-1000", "machinery", "germany", "stuttgart");
const automation = company("Beispiel Automation GmbH", "beispielautomation.example.net", "201-500", "industrial automation", "austria", "linz");
const antriebe = company("Muster Antriebe GmbH", "musterantriebe.example.org", "51-200", "machinery", "germany", "ulm");
const meccanica = company("Test Meccanica Srl", "testmeccanica.example.com", "501-1000", "machinery", "italy", "bologna");
const handel = company("Beispiel Handel GmbH", "beispielhandel.example.net", "11-50", "retail", "germany", "mainz");

export const EXAMPLE_LEADS: Record<ExampleId, Lead[]> = {
  US: [
    ...people(freight, [["Alex", "Sample", "VP of Operations", "operations", ["vp"], "2022-04"]]),
    ...people(logistics, [["Taylor", "Example", "Director of Operations", null, [], "2026-11"]]),
    ...people(cartage, [["Casey", "Demo", "Director of Operations", "operations", ["director"], "2019-09"]]),
    ...people(haulage, [["Morgan", "Test", "Operations Director", "operations", ["director"]]]),
    ...people(freight, [["Jamie", "Sample", "Operations, Dispatch", "operations", [], "2024-11"]]),
    ...people(logistics, [["Riley", "Example", "Marketing Director", "marketing", ["director"], "2023-06"]]),
    ...people(freight, [["Drew", "Sample", "Operations Coordinator", "operations", ["entry"], "2026-04"]], false),
    ...people(dockside, [["Avery", "Test", "Director of Operations", "operations", ["director"]]]),
  ],
  UK: [
    ...people(foods, [["Jordan", "Example", "Operations Director", "operations", ["director"], "2021-08"]]),
    ...people(dairy, [["Sam", "Sample", "Operations Manager", null, [], "2026-10"]]),
    ...people(bakehouse, [["Charlie", "Test", "Operations Director", "operations", ["director"], "2018-02"]]),
    ...people(drinks, [["Ellis", "Example", "Operations Manager", "operations", ["manager"]]]),
    ...people(foods, [["Frankie", "Sample", "Operations, Cold Rooms", "operations", [], "2025-01"]]),
    ...people(dairy, [["Harper", "Demo", "Head of Marketing", "marketing", ["director"], "2023-05"]]),
    ...people(foods, [["Kit", "Example", "Operations Apprentice", "operations", ["training"], "2026-09"]], false),
    ...people(rota, [["Rowan", "Test", "Operations Director", "operations", ["director"]]]),
  ],
  IN: [
    ...people(fintech, [["Riya", "Sample", "Chief Financial Officer", "finance", ["cxo"], "2020-07"]]),
    ...people(lending, [["Arjun", "Example", "Finance Director", null, [], "2026-11"]]),
    ...people(payments, [["Priya", "Test", "Finance Director", "finance", ["director"], "2022-10"]]),
    ...people(remit, [["Vikram", "Sample", "Finance Director, India", "finance", ["director"]]]),
    ...people(fintech, [["Neha", "Example", "Finance, Treasury", "finance", [], "2024-03"]]),
    ...people(lending, [["Karan", "Demo", "Marketing Director", "marketing", ["director"]]]),
    ...people(fintech, [["Anika", "Sample", "Junior Finance Associate", "finance", ["entry"], "2026-06"]], false),
    ...people(apps, [["Rohan", "Test", "Finance Director", "finance", ["director"], "2023-12"]]),
  ],
  SE: [
    ...people(energi, [["Lars", "Exempel", "Head of Operations", "operations", ["director"], "2021-03"]]),
    ...people(vind, [["Astrid", "Test", "Engineering Director", null, [], "2026-10"]]),
    ...people(kraft, [["Nils", "Exempel", "Engineering Director", "engineering", ["director"], "2017"]]),
    ...people(sol, [["Karin", "Sample", "Head of Operations", "operations", ["director"]]]),
    ...people(energi, [["Johan", "Exempel", "Operations, Grid", "operations", [], "2024-08"]]),
    ...people(vind, [["Sofia", "Test", "Marketing Manager", "marketing", ["manager"], "2025-02"]]),
    ...people(energi, [["Erik", "Demo", "Engineering Intern", "engineering", ["training"], "2026-10"]], false),
    ...people(butik, [["Linnea", "Sample", "Head of Operations", "operations", ["director"]]]),
  ],
  DE: [
    ...people(maschinenbau, [["Max", "Muster", "Head of Operations", "operations", ["director"], "2020-05"]]),
    ...people(automation, [["Lena", "Beispiel", "Leiterin Engineering", null, [], "2026-11"]]),
    ...people(antriebe, [["Tom", "Muster", "Director of Engineering", "engineering", ["director"], "2019-01"]]),
    ...people(meccanica, [["Paula", "Beispiel", "Head of Operations, Austria", "operations", ["director"]]]),
    ...people(maschinenbau, [["Jonas", "Muster", "Operations, Instandhaltung", "operations", [], "2024-11"]]),
    ...people(automation, [["Sarah", "Beispiel", "Marketing Managerin", "marketing", ["manager"], "2023-09"]]),
    ...people(maschinenbau, [["Leon", "Muster", "Werkstudent Engineering", "engineering", ["training"], "2026-10"]], false),
    ...people(handel, [["Emma", "Beispiel", "Head of Operations", "operations", ["director"]]]),
  ],
};

/** What a demo search ranks when no example is named (a profile the user filled in): the leads of all five markets. */
export const ALL_EXAMPLE_LEADS: Lead[] = Object.values(EXAMPLE_LEADS).flat();
