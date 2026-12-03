import type { Lead } from "../leads/types";
import type { ExampleId } from "./examples";
import { company, people } from "./leads";

// INVENTED DATA. None of these people or companies exist. Names are built on words for "example", "sample" or "test" in several
// languages, and every web address is on a reserved example domain. Never put a real person here.
//
// Eight leads for each of the five examples (docs/quality/TEST-BUSINESSES.md), made so that against the example's fixed profile
// two are High, three Medium and three Low (pinned in tests/exampleLeads.test.ts). In each set:
// - one person's job title names another country than the company's headquarters (the record has no country for a person);
// - one record states no role and no level, so both are read from the job title.

const cafe = company("Café Beispiel Morgenrot", "morgenrot.example.com", "1-10", "restaurants", "germany", "berlin");
const bakery = company("Bäckerei Muster Kornfeld", "kornfeld.example.net", "11-50", "food & beverages", "austria", "graz");
const gasthaus = company("Sample Gasthaus Gruppe", "gasthaus.example.org", "51-200", "restaurants", "germany", "cologne");
const trattoria = company("Trattoria Esempio Alpina", "alpina.example.com", "11-50", "restaurants", "italy", "bolzano");
const pension = company("Pension Beispiel Seeblick", "seeblick.example.net", "1-10", "hospitality", "germany", "lindau");
const catering = company("Muster Catering Konzern", "catering.example.org", "201-500", "food & beverages", "france", "lyon");

const kisten = company("Kistenwerk Beispiel Logistik", "kistenwerk.example.com", "501-1000", "logistics and supply chain", "germany", "duisburg");
const hallen = company("Hallen Muster Lager", "hallen.example.net", "201-500", "warehousing", "austria", "linz");
const grosslager = company("Großlager Sample AG", "grosslager.example.org", "1001-5000", "logistics and supply chain", "switzerland", "basel");
const opslag = company("Voorbeeld Opslag", "opslag.example.com", "201-500", "warehousing", "netherlands", "venlo");
const farben = company("Probe Farbenwerk", "farbenwerk.example.net", "1001-5000", "chemicals", "germany", "mannheim");

const zahnrad = company("Zahnrad Beispiel Automotive", "zahnrad.example.com", "1001-5000", "automotive", "germany", "stuttgart");
const componentes = company("Ejemplo Componentes Auto", "componentes.example.net", "501-1000", "automotive", "spain", "valencia");
const guss = company("Muster Guss Steiermark", "guss.example.org", "1001-5000", "automotive", "austria", "steyr");
const frankreich = company("Exemple Pièces Auto", "pieces.example.com", "201-500", "automotive", "france", "lille");
const macchine = company("Esempio Macchine", "macchine.example.net", "1001-5000", "machinery", "italy", "turin");
const pruefsoft = company("Sample Prüfsoftware", "pruefsoftware.example.org", "11-50", "computer software", "germany", "aachen");

const handel = company("Beispiel Handelshaus", "handelshaus.example.com", "201-500", "retail", "germany", "hanover");
const mjukvara = company("Exempel Mjukvara", "mjukvara.example.net", "51-200", "computer software", "sweden", "gothenburg");
const foods = company("Eksempel Foods", "eksempel.example.org", "1001-5000", "food production", "denmark", "aarhus");
const techniek = company("Voorbeeld Techniek", "techniek.example.com", "201-500", "machinery", "netherlands", "eindhoven");
const energia = company("Esimerkki Energia", "esimerkki.example.net", "501-1000", "utilities", "finland", "tampere");
const atelier = company("Exemple Atelier", "atelier.example.org", "1-10", "design", "france", "nantes");

const fernfracht = company("Fernfracht Beispiel", "fernfracht.example.com", "5001-10000", "transportation/trucking/railroad", "germany", "bremen");
const haulage = company("Sample Haulage Group", "haulage.example.net", "10001+", "logistics and supply chain", "united kingdom", "leeds");
const przyklad = company("Przykład Transport", "przyklad.example.org", "501-1000", "transportation/trucking/railroad", "poland", "poznan");
const vracht = company("Voorbeeld Vracht", "vracht.example.com", "1001-5000", "transportation/trucking/railroad", "belgium", "antwerp");
const wagens = company("Voorbeeld Wagens", "wagens.example.net", "10001+", "automotive", "netherlands", "rotterdam");
const routen = company("Probe Routensoftware", "routen.example.org", "11-50", "computer software", "germany", "bonn");

export const EXAMPLE_LEADS: Record<ExampleId, Lead[]> = {
  T1: [
    ...people(cafe, [["Anja", "Muster", "Inhaberin & Operations", "operations", ["owner"], "2018-05"]]),
    ...people(bakery, [["Bruno", "Probe", "Owner and Operations", null, []]], false),
    ...people(gasthaus, [["Clara", "Sample", "Owner & Operations", "operations", ["owner"], "2022-02"]]),
    ...people(trattoria, [["Dario", "Esempio", "Owner, Operations Austria", "operations", ["owner"]]]),
    ...people(pension, [["Emil", "Testmann", "Inhaber, Operations", "operations", ["owner"], "2015"]], false),
    ...people(cafe, [["Frieda", "Beispiel", "Marketing Manager", "marketing", ["manager"], "2025-03"]]),
    ...people(bakery, [["Gustav", "Musterbach", "Operations Manager", "operations", ["manager"]]]),
    ...people(catering, [["Hanna", "Samplemann", "Owner & Operations", "operations", ["owner"], "2012"]]),
  ],
  T2: [
    ...people(kisten, [["Ida", "Beispiel", "Head of Operations", "operations", ["director"], "2021-08"]]),
    ...people(hallen, [["Jakob", "Muster", "Operations Manager Lager", null, []]], false),
    ...people(grosslager, [["Klara", "Sample", "Director of Operations", "operations", ["director"], "2019-01"]]),
    ...people(opslag, [["Lorenz", "Probe", "Site Operations Manager Austria", "operations", ["manager"]]]),
    ...people(kisten, [["Marta", "Testfeld", "Operations, Wareneingang", "operations", [], "2024-11"]]),
    ...people(kisten, [["Nils", "Beispielmann", "Head of Sales", "sales", ["director"], "2023-06"]]),
    ...people(hallen, [["Oda", "Musterfrau", "Junior Operations Coordinator", "operations", ["entry"], "2026-04"]]),
    ...people(farben, [["Piet", "Voorbeeld", "Head of Operations", "operations", ["director"]]]),
  ],
  T3: [
    ...people(zahnrad, [["Quentin", "Exemple", "VP Quality and Production", "operations", ["vp"], "2020-09"]]),
    ...people(componentes, [["Rocío", "Ejemplo", "Director of Engineering", null, []]]),
    ...people(guss, [["Stefan", "Muster", "Head of Operations, Plant Italy", "operations", ["director"], "2017"]]),
    ...people(frankreich, [["Théa", "Exemple", "Director of Operations", "operations", ["director"]]]),
    ...people(macchine, [["Ugo", "Esempio", "Engineering Director", "engineering", ["director"], "2023-04"]]),
    ...people(zahnrad, [["Vera", "Beispiel", "HR Director", "human_resources", ["director"]]]),
    ...people(zahnrad, [["Willi", "Testmann", "Quality Manager", "operations", ["manager"], "2022-12"]], false),
    ...people(pruefsoft, [["Xaver", "Sample", "VP Engineering", "engineering", ["vp"], "2025-07"]]),
  ],
  T4: [
    ...people(handel, [["Yara", "Beispiel", "HR Director", "human_resources", ["director"], "2022-03"]]),
    ...people(mjukvara, [["Anders", "Exempel", "Finance Director", null, []]]),
    ...people(foods, [["Birte", "Eksempel", "VP Finance", "finance", ["vp"], "2018-06"]]),
    ...people(techniek, [["Casper", "Voorbeeld", "HR Director Norway", "human_resources", ["director"]]]),
    ...people(energia, [["Dörte", "Muster", "Finance, Payroll", "finance", [], "2020-10"]], false),
    ...people(mjukvara, [["Erik", "Exempel", "Marketing Director", "marketing", ["director"]]]),
    ...people(handel, [["Fanny", "Sample", "HR Manager", "human_resources", ["manager"], "2025-01"]]),
    ...people(atelier, [["Gilles", "Exemple", "Finance Director", "finance", ["director"]]]),
  ],
  T5: [
    ...people(fernfracht, [["Henrik", "Beispiel", "VP Fleet Operations", "operations", ["vp"], "2021-02"]]),
    ...people(haulage, [["Imogen", "Sample", "Chief Operating Officer", null, []]]),
    ...people(przyklad, [["Janusz", "Przykład", "VP Operations", "operations", ["vp"], "2024-05"]]),
    ...people(vracht, [["Kasia", "Przykład", "VP Operations Poland", "operations", ["vp"]]]),
    ...people(wagens, [["Lotte", "Voorbeeld", "Chief Information Officer", "engineering", ["cxo"], "2019-11"]]),
    ...people(fernfracht, [["Mats", "Muster", "VP Finance", "finance", ["vp"]]], false),
    ...people(haulage, [["Nora", "Testfeld", "Director of Fleet Operations", "operations", ["director"], "2023-09"]]),
    ...people(routen, [["Oskar", "Probe", "CTO", "engineering", ["cxo"], "2026-02"]]),
  ],
};
