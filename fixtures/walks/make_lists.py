"""Builds the three invented contact lists described in ANSWERS.md.

Run: python3 make_lists.py   (fixed seed, so the same files come out again)
Everything is invented. Domains are example.com/.org/.net, the only phone
number is +49 30 0000000.

Rule that keeps the answer sheet true: a filler contact at a company that
matches the seller's wishes never gets the wanted department AND seniority.
"""

import csv
import io
import random
from collections import Counter
from datetime import date, datetime, timedelta
from pathlib import Path

SEED = 1227
HERE = Path(__file__).resolve().parent
PHONE = "+49 30 0000000"
TLDS = ["com", "org", "net"]


def slug(text):
    text = text.lower()
    for a, b in (("ä", "ae"), ("ö", "oe"), ("ü", "ue"), ("ß", "ss")):
        text = text.replace(a, b)
    return "".join(c if c.isascii() and c.isalnum() else "-" for c in text).strip("-").replace("--", "-").replace("--", "-")


def domain_for(company, rng):
    words = [w for w in slug(company).split("-") if w not in ("gmbh", "ag", "kg", "co", "eg", "ggmbh", "s", "r", "l", "p", "a", "llc", "inc", "ltd", "")]
    return f"{'-'.join(words[:2]) or 'firma'}.example.{rng.choice(TLDS)}"


def mail(first, last, domain):
    return f"{slug(first)}.{slug(last)}@{domain}"


class Names:
    """Hands out full names that are not used yet. Named people are reserved."""

    def __init__(self, rng, female, male, last, reserved):
        self.rng, self.female, self.male, self.last = rng, female, male, last
        self.used = set(reserved)

    def take(self):
        while True:
            woman = self.rng.random() < 0.45
            first = self.rng.choice(self.female if woman else self.male)
            last = self.rng.choice(self.last)
            if (first, last) not in self.used:
                self.used.add((first, last))
                return first, last, woman


def spread(rng, rows, named):
    """Puts the named rows at random places among the filler rows."""
    rows = rows[:]
    for row in named:
        rows.insert(rng.randrange(len(rows) + 1), row)
    return rows


def write_csv(path, rows, delimiter, encoding):
    buf = io.StringIO(newline="")
    csv.writer(buf, delimiter=delimiter, lineterminator="\r\n").writerows(rows)
    path.write_bytes(buf.getvalue().encode(encoding))


# ---------------------------------------------------------------- seller 1 (p2)

P2_HEADER = ["Firma", "Anrede", "Vorname", "Nachname", "Position", "Abteilung", "E-Mail", "Telefon",
             "Branche", "Anzahl Mitarbeiter", "PLZ", "Ort", "Land", "Erfasst am", "Notiz"]

# company, anrede, first, last, title, department, industry, employees, plz, town, country
P2_NAMED = [
    ("Talheimer Feinkost GmbH", "Frau", "Annegret", "Vossbeck", "Produktionsleiterin", "Produktion", "Lebensmittel", "320", "74321", "Talheim", "Deutschland"),
    ("Brauerei Hollerbach GmbH & Co. KG", "Herr", "Jürgen", "Kastenried", "Technischer Leiter", "Technik", "Getränke", "ca. 180", "87452", "Hollerbach", "Deutschland"),
    ("Confiserie Roßwälder AG", "Frau", "Sabine", "Möhlenkamp", "Werksleiterin", "Werksleitung", "Süßwaren", "450", "4820", "Roßwald", "Österreich"),
    ("Naturkosmetik Firnblick AG", "Herr", "Reto", "Amsteiner", "Leiter Produktion und Technik", "Produktion", "Kosmetik", "200-249", "6390", "Firnblick", "Schweiz"),
    ("Molkerei Weidengrund eG", "Herr", "Björn", "Strußmann", "Betriebsleiter", "Betrieb", "Molkerei", "ca. 120", "25899", "Weidengrund", "Deutschland"),
    ("Werbeagentur Buntfink", "Herr", "Kevin", "Prötzel", "Praktikant Marketing", "Marketing", "Werbeagentur", "3", "10999", "Berlin", "Deutschland"),
    ("Ferranzetti Macchine S.r.l.", "Herr", "Marco", "Ferranzetti", "Vertriebsleiter Verpackungsmaschinen", "Vertrieb", "Maschinenbau", "90", "41100", "Modena", "Italien"),
    ("Berufskolleg Am Stadtwald", "Frau", "Chantal", "Zwickelhuber", "Studentin", "", "Bildung", "1.200", "45133", "Essen", "Deutschland"),
    ("Quastenberg IT-Service", "Herr", "Dennis", "Quastenberg", "Inhaber", "IT", "IT-Dienstleistung", "1", "33602", "Bielefeld", "Deutschland"),
    ("Brightmoor Talent LLC", "Frau", "Patricia", "Hollowbrook", "Recruiterin", "Personal", "Personalvermittlung", "12.000", "60601", "Chicago", "USA"),
    ("Wiebking & Söhne GmbH", "Herr", "Thorsten", "Wiebking", "Produktionsleiter", "Produktion", "", "210", "32049", "Herford", "Deutschland"),
    ("Havelmühle GmbH", "Frau", "Meike", "Aschendorf", "Produktionsleiterin", "Produktion", "Backwaren", "", "14770", "Brandenburg", "Deutschland"),
    ("Alpquell GmbH", "Herr", "Florian", "Pichlmoser", "Technischer Leiter", "Technik", "Getränke", "160", "", "", ""),
    ("Salzach Pflegeserie GmbH", "Frau", "Ulrike", "Dornfelder", "", "", "Kosmetik", "140", "5020", "Salzburg", "Österreich"),
    ("", "Herr", "Hakan", "Özbayrak", "Leiter Technik", "Technik", "", "", "", "", ""),
    ("Trautwein KG", "Frau", "Gisela", "Trautwein", "Betriebsleiterin", "Betrieb", "", "", "79098", "Freiburg", "Deutschland"),
]

# spellings, industry, employees, plz, town, country, how often
P2_REPEATED = [
    (["Talheimer Feinkost GmbH", "Talheimer Feinkost", "TALHEIMER FEINKOST GMBH", "Talheimer Feinkost Gmbh "], "Lebensmittel", 320, "74321", "Talheim", "Deutschland", 4),
    (["Grünbacher Fruchtsäfte GmbH", "Grünbacher Fruchtsäfte", "Gruenbacher Fruchtsaefte GmbH", "Grünbacher Fruchtsäfte GmbH & Co. KG"], "Getränke", 140, "94032", "Grünbach", "Deutschland", 5),
    (["Brauerei Hollerbach GmbH & Co. KG", "Brauerei Hollerbach", "Hollerbach Bräu"], "Getränke", 180, "87452", "Hollerbach", "Deutschland", 3),
    (["Kartonagen Meißner AG", "Kartonagen Meißner", "Meißner Kartonagen AG"], "Verpackung", 750, "01662", "Meißen", "Deutschland", 4),
    (["Öztürk & Weiß Logistik GmbH", "Öztürk und Weiß Logistik", "Öztürk & Weiss Logistik GmbH"], "Logistik", 85, "47051", "Duisburg", "Deutschland", 4),
]

# company, industry, employees, plz, town, country
P2_OTHERS = [
    ("Bäckerei Körnerglück GmbH", "Backwaren", 75, "48143", "Münster", "Deutschland"),
    ("Schokoladenmanufaktur Weißdorn", "Süßwaren", 22, "99084", "Erfurt", "Deutschland"),
    ("Nudelwerk Schäfflingen GmbH", "Lebensmittel", 130, "89073", "Schäfflingen", "Deutschland"),
    ("Mostkellerei Obstgarten KG", "Getränke", 18, "88045", "Obstried", "Deutschland"),
    ("Großmolkerei Nordwiese AG", "Molkerei", 2400, "24103", "Nordwiese", "Deutschland"),
    ("Kräuterhof Lüttgen GmbH", "Lebensmittel", 60, "53111", "Lüttgen", "Deutschland"),
    ("Seifensiederei Blütenweiß", "Kosmetik", 9, "04109", "Leipzig", "Deutschland"),
    ("Cremewerk Aurelle GmbH", "Kosmetik", 260, "76133", "Aurell", "Deutschland"),
    ("Tiroler Speckstube GmbH", "Lebensmittel", 95, "6020", "Innsbruck", "Österreich"),
    ("Zürisee Getränke AG", "Getränke", 1100, "8805", "Seefeld", "Schweiz"),
    ("Pharmawerk Lindenhöhe AG", "Pharma", 340, "35037", "Lindenhöhe", "Deutschland"),
    ("Chemische Fabrik Ruhrtal GmbH", "Chemie", 410, "45879", "Ruhrtal", "Deutschland"),
    ("Autoteile Kößler GmbH", "Automobilzulieferer", 620, "71634", "Kößlingen", "Deutschland"),
    ("Möbelwerk Eichhorst", "Möbel", 230, "32105", "Eichhorst", "Deutschland"),
    ("Druckhaus Schönfärber", "Druck", 40, "28195", "Bremen", "Deutschland"),
    ("Folienwerk Übersee GmbH", "Verpackung", 190, "21079", "Hamburg", "Deutschland"),
    ("Stahlbau Grießhaber", "Metallbau", 55, "72070", "Grießhab", "Deutschland"),
    ("Handelshaus Brückner OHG", "Großhandel", 33, "90402", "Nürnberg", "Deutschland"),
    ("Maschinenfabrik Dörrenberg", "Maschinenbau", 280, "57072", "Siegen", "Deutschland"),
    ("Beratung Weitblick", "Unternehmensberatung", 6, "50667", "Köln", "Deutschland"),
    ("Delizie Montaro S.p.A.", "Lebensmittel", 210, "37121", "Verona", "Italien"),
    ("Brasserie Vauclaire SA", "Getränke", 130, "67000", "Straßburg", "Frankreich"),
    ("Smakowita Lipka Sp. z o.o.", "Lebensmittel", 270, "60-001", "Posen", "Polen"),
    ("Van der Molendijk Zuivel B.V.", "Molkerei", 160, "8011", "Zwolle", "Niederlande"),
    ("Shenlan Packtech Co. Ltd.", "Maschinenbau", 800, "", "Ningbo", "China"),
]

TITLES_M_WANTED = [("Produktionsleiter", "Produktion"), ("Leiter Produktion", "Produktion"), ("Werksleiter", "Werksleitung"),
                   ("Betriebsleiter", "Betrieb"), ("Technischer Leiter", "Technik"), ("Leiter Instandhaltung", "Instandhaltung")]
TITLES_F_WANTED = [("Produktionsleiterin", "Produktion"), ("Leiterin Produktion", "Produktion"), ("Werksleiterin", "Werksleitung"),
                   ("Betriebsleiterin", "Betrieb"), ("Technische Leiterin", "Technik")]
TITLES_M_OTHER = [("Einkäufer", "Einkauf"), ("Leiter Einkauf", "Einkauf"), ("Vertriebsleiter", "Vertrieb"), ("Außendienst", "Vertrieb"),
                  ("Marketingleiter", "Marketing"), ("Geschäftsführer", "Geschäftsführung"), ("Maschinenbediener", "Produktion"),
                  ("Auszubildender Mechatroniker", "Technik"), ("Werkstudent", ""), ("Controller", "Finanzen"), ("Messebesucher", "")]
TITLES_F_OTHER = [("Einkäuferin", "Einkauf"), ("Leiterin Einkauf", "Einkauf"), ("Vertriebsassistentin", "Vertrieb"),
                  ("Marketing Managerin", "Marketing"), ("Geschäftsführerin", "Geschäftsführung"), ("Assistenz der Geschäftsführung", "Geschäftsführung"),
                  ("Maschinenbedienerin", "Produktion"), ("Sachbearbeiterin Qualitätssicherung", "QS"), ("Buchhalterin", "Buchhaltung"), ("Praktikantin", "")]

P2_FEMALE = ["Anja", "Bärbel", "Christiane", "Doreen", "Elke", "Franziska", "Heike", "Jana", "Käthe", "Lena", "Monika", "Nadine", "Petra", "Silke", "Tanja", "Vroni"]
P2_MALE = ["Andreas", "Bernd", "Christoph", "Dirk", "Günter", "Holger", "Jörg", "Klaus", "Lars", "Markus", "Norbert", "Rüdiger", "Sören", "Uwe", "Volker", "Wolfgang"]
P2_LAST = ["Achterberg", "Bühlmaier", "Claußnitz", "Dämmrich", "Eschenlohr", "Fröschl", "Gänsicke", "Haßfelder", "Immenkötter", "Jäschkowitz",
           "Kühnrich", "Lößnitzer", "Mückenheim", "Nußbaumer", "Ohlendiek", "Pützfeld", "Rößler-Kamm", "Schüßlbauer", "Teichgräber", "Überacker",
           "Vogelsänger", "Wäschle", "Zöllinger", "Brömmelkamp", "Grießmayr", "Härtlein", "Krähwinkel", "Weißhaupt"]
P2_NOTES = ["", "", "", "", "", "Katalog mitgegeben", "Rückruf gewünscht", "nur Kugelschreiber geholt", "Termin im Januar?",
            "interessiert an Palettierer", "Visitenkarte schlecht lesbar", "will Preisliste", "Kollege vom Stand kennt ihn/sie", "Frühjahr nochmal melden"]


def size_text(n, rng):
    """An employee count the way a German types it. Ranges never cross 50 or 500."""
    if n is None:
        return ""
    plain = f"{n:,}".replace(",", ".")
    style = rng.choices(["plain", "ca", "range", "empty"], weights=[45, 22, 18, 15])[0]
    if style == "empty":
        return ""
    if style == "ca":
        return f"ca. {plain}"
    if style == "range":
        for low, high, text in ((1, 9, "1-9"), (10, 49, "10-49"), (50, 99, "50-99"), (100, 199, "100-199"),
                                (200, 249, "200-249"), (250, 500, "250 bis 500"), (501, 1000, "501-1.000")):
            if low <= n <= high:
                return text
        return "über 1.000"
    return plain


def wanted_p2(industry, employees, country):
    return (industry in ("Lebensmittel", "Süßwaren", "Backwaren", "Molkerei", "Getränke", "Kosmetik")
            and 50 <= employees <= 500 and country in ("Deutschland", "Österreich", "Schweiz"))


def build_p2():
    rng = random.Random(SEED)
    names = Names(rng, P2_FEMALE, P2_MALE, P2_LAST, [(r[2], r[3]) for r in P2_NAMED])

    def fair_day():
        return f"{rng.choice([13, 14, 15]):02d}.10.2026"

    def row(company, industry, employees, plz, town, country):
        first, last, woman = names.take()
        target = wanted_p2(industry, employees, country)
        wanted_pool = TITLES_F_WANTED if woman else TITLES_M_WANTED
        other_pool = TITLES_F_OTHER if woman else TITLES_M_OTHER
        pool = other_pool if target or rng.random() < 0.7 else wanted_pool
        title, dept = rng.choice(pool)
        email = mail(first, last, domain_for(company or f"privat {last}", random.Random(company or last)))
        out = [company, "Frau" if woman else "Herr", first, last, title, dept if rng.random() < 0.7 else "",
               email if rng.random() < 0.9 else "", PHONE if rng.random() < 0.5 else "",
               industry if rng.random() < 0.85 else "", size_text(employees, rng), plz, town,
               country if rng.random() < 0.92 else "", fair_day(), rng.choice(P2_NOTES)]
        return out

    filler = []
    for spellings, industry, employees, plz, town, country, count in P2_REPEATED:
        for i in range(count):
            filler.append(row(spellings[i % len(spellings)], industry, employees, plz, town, country))

    total = 180 - len(P2_NAMED)
    no_company, no_name, duplicates = 6, 5, 3
    ordinary = total - len(filler) - no_company - no_name - duplicates
    order = P2_OTHERS[:]
    rng.shuffle(order)
    for i in range(ordinary):
        filler.append(row(*(order[i] if i < len(order) else rng.choice(P2_OTHERS))))

    for _ in range(no_company):
        first, last, woman = names.take()
        title, dept = rng.choice(TITLES_F_OTHER if woman else TITLES_M_OTHER)
        filler.append(["", "Frau" if woman else "Herr", first, last, title, "", "", PHONE, "", "", "", "", "", fair_day(),
                       rng.choice(["Karte ohne Firma", "privat hier", "Zettel am Stand"])])

    for i in range(no_name):
        base = row(*rng.choice(P2_OTHERS))
        base[1] = base[2] = base[3] = ""
        base[6] = f"info@{domain_for(base[0], random.Random(base[0]))}" if i % 2 == 0 else ""
        base[14] = "nur Firmenkarte"
        filler.append(base)

    # the same person scanned twice
    for original in rng.sample([r for r in filler if r[0] and r[3]], duplicates):
        copy = original[:]
        copy[13] = "15.10.2026"
        copy[14] = "doppelt gescannt?"
        filler.append(copy)

    rng.shuffle(filler)

    named = []
    for company, anrede, first, last, title, dept, industry, employees, plz, town, country in P2_NAMED:
        dom = domain_for(company or f"privat {last}", random.Random(company or last))
        named.append([company, anrede, first, last, title, dept, mail(first, last, dom), PHONE if country == "Deutschland" else "",
                      industry, employees, plz, town, country, fair_day(), ""])

    rows = spread(rng, filler, named)

    # the two cells that begin with "="
    plain = [r for r in filler if r[3] and r[0]]
    first_cell, second_cell = rng.sample(plain, 2)
    first_cell[14] = "=> Angebot schicken"
    second_cell[7] = "=" + PHONE

    empty = [""] * len(P2_HEADER)
    for position in (141, 96, 95, 47):
        rows.insert(position, empty)

    title_row = ["Kontakte Verpackungsmesse Herbst 2026 – Halle 3, Stand 214"] + [""] * (len(P2_HEADER) - 1)
    write_csv(HERE / "p2-trade-fair.csv", [title_row, empty, P2_HEADER] + rows, ";", "cp1252")


# ---------------------------------------------------------------- seller 2 (p3)

P3_HEADER = ["Record ID", "First Name", "Last Name", "Email", "Phone Number", "Job Title", "Contact owner", "Lifecycle Stage",
             "Lead Status", "Create Date", "Last Activity Date", "City", "Associated Company", "Associated Company IDs",
             "Company Domain Name", "Industry", "Number of Employees", "Country/Region"]

# company, first, last, title, industry, employees, country, city
P3_NAMED = [
    ("Brackenfold Facilities", "Siobhan", "Kettleworth", "Operations Director", "Facilities Services", "140", "United Kingdom", "Leeds"),
    ("Tidewell Building Services", "Declan", "O'Harrigan", "Service Manager", "Construction", "85", "Ireland", "Cork"),
    ("Copperline Utilities", "Priya", "Ramanvell", "Head of Field Operations", "Utilities", "220", "United Kingdom", "Bristol"),
    ("Norrwick Mechanical & Electrical", "Gareth", "Pellingham", "Head of Service", "Construction", "60", "United Kingdom", "Cardiff"),
    ("Lanternhill Facility Group", "Aoife", "Brannagh", "Field Service Manager", "Facilities Services", "45", "Ireland", "Galway"),
    ("Quillfeather Games", "Tyler", "Brockwell", "Marketing Intern", "Computer Games", "8", "United States", "Austin"),
    ("Harbour Sable Bank", "Mei-Ling", "Zhouvan", "Investment Analyst", "Banking", "25000", "Singapore", "Singapore"),
    ("Ashgrovel Tutoring", "Rupert", "Ashgrovel", "Student", "Education Management", "1", "Australia", "Hobart"),
    ("Maison Vauthrin", "Camille", "Vauthrin", "HR Assistant", "Apparel & Fashion", "4", "France", "Lyon"),
    ("Rotamoor Software", "Brandon", "Skelpher", "Sales Development Representative", "Computer Software", "30", "United States", "Denver"),
    ("Mossgate Group", "Hannah", "Thrussell", "Operations Manager", "", "80", "United Kingdom", "Derby"),
    ("Ferrybank Support", "Conor", "Mulqueeny", "Operations Manager", "Facilities Services", "", "Ireland", "Limerick"),
    ("Greyloch Maintenance", "Oliver", "Stanmoreton", "Service Director", "Facilities Services", "120", "", ""),
    ("Kestrelby Contracts", "Fatima", "Elsharrow", "", "Construction", "95", "United Kingdom", "Luton"),
    ("", "Lewis", "Pargetson", "Operations Manager", "", "", "", ""),
    ("Oakmere Holdings", "Niamh", "Cullotyvale", "Head of Operations", "", "", "United Kingdom", "York"),
]

CO_A = ["Aldermoss", "Bramblecote", "Cinderwick", "Dunvarrow", "Elmsquill", "Foxquern", "Garnetholm", "Hollowquist", "Ironbrack", "Junivale",
        "Kingsquern", "Larkspindle", "Marlowick", "Nettlequay", "Orchelm", "Pennyquill", "Quarrowby", "Ravensquill", "Saltquern", "Thornquist",
        "Umberfold", "Vellacroft", "Wrenquist", "Yarrowquay", "Amblethorne", "Birchquay", "Coldmarrow", "Driftwyke", "Eskmarrow", "Fallowquin"]
CO_B = {
    "Facilities Services": ["Facilities", "FM Services", "Property Care", "Cleaning & Maintenance"],
    "Construction": ["Building Services", "Electrical Contractors", "Heating & Cooling", "Construction"],
    "Utilities": ["Utilities", "Water Services", "Energy Networks"],
    "Computer Software": ["Software", "Apps", "Cloud"],
    "Banking": ["Bank", "Capital"],
    "Marketing and Advertising": ["Creative", "Media", "Agency"],
    "Retail": ["Stores", "Retail", "Outlet"],
    "Higher Education": ["College", "Institute"],
    "Hospital & Health Care": ["Health", "Clinics"],
    "Logistics and Supply Chain": ["Logistics", "Freight"],
    "Food & Beverages": ["Foods", "Drinks Co"],
    "Legal Services": ["Legal", "Law"],
}
P3_GOOD = ["Facilities Services", "Construction", "Utilities"]
P3_OPS_SENIOR = ["Operations Manager", "Operations Director", "Head of Operations", "Service Manager", "Head of Service", "Field Service Manager"]
P3_OTHER = ["Finance Manager", "Finance Director", "HR Advisor", "Marketing Manager", "Marketing Executive", "Sales Manager", "Account Manager",
            "Field Technician", "Electrical Engineer", "Apprentice", "Operations Coordinator", "Scheduling Assistant", "Managing Director",
            "Owner", "Office Administrator", "Procurement Officer", "IT Manager", "Accounts Assistant", "Receptionist", "Quantity Surveyor"]
P3_FEMALE = ["Amelia", "Bethan", "Chloe", "Deirdre", "Eleni", "Freya", "Grace", "Imogen", "Jasmine", "Kavita", "Leanne", "Maeve", "Nicola", "Orla",
             "Poppy", "Rebecca", "Saoirse", "Tanisha", "Victoria", "Zara", "Ines", "Marta", "Sophie", "Laura", "Ruby"]
P3_MALE = ["Aaron", "Callum", "Darragh", "Ethan", "Finley", "George", "Harvey", "Isaac", "Jamie", "Kieran", "Liam", "Mohammed", "Nathan", "Owen",
           "Padraig", "Rhys", "Samuel", "Thomas", "Vikram", "William", "Yusuf", "Adrian", "Craig", "Dominic", "Stuart"]
P3_LAST = ["Abberley", "Brackwater", "Coldicott", "Dunnaway", "Ellersby", "Fairbrass", "Gilhooly", "Hartigale", "Inchbald", "Jellicombe",
           "Kilbraith", "Lumsdale", "Merriweld", "Nuttingham", "Oakshott", "Pemberly", "Quennell", "Ruddlestone", "Scattergood", "Tilsworth",
           "Underhay", "Varndell", "Wetherall", "Yelland", "Ainscow", "Birkenshaw", "Crowhurst", "Dewsnap", "Embleton", "Fothergay",
           "Gathercole", "Hollingdrake", "Illingsworth", "Kemplay", "Loxley-Hart", "Mabbutt", "Nettleship", "Ollerenshaw", "Pickavance",
           "Ramsbotham", "Silcock", "Thackray", "Verrill", "Winstanhope", "Duvallon", "Osterholt", "Castellvi", "Raghunath", "McElhatton", "Penhaligon"]
CITIES = {"United Kingdom": ["London", "Manchester", "Sheffield", "Glasgow", "Belfast", "Norwich"], "Ireland": ["Dublin", "Waterford", "Sligo"],
          "United States": ["Boston", "Chicago", "Portland"], "Germany": ["Hamburg", "Stuttgart"], "Netherlands": ["Utrecht", "Breda"],
          "France": ["Nantes", "Lille"], "Australia": ["Perth", "Geelong"], "India": ["Pune", "Kochi"], "Spain": ["Valencia", "Bilbao"]}
OWNERS = ["Jordan Sample", "Alex Sample", "Sam Sample", "Robin Sample", ""]


def wanted_p3(c):
    return c["industry"] in P3_GOOD and 20 <= c["employees"] <= 250 and c["country"] in ("United Kingdom", "Ireland")


def p3_companies(rng, count, reserved):
    seen, companies = set(reserved), []
    while len(companies) < count:
        industry = rng.choice(P3_GOOD) if rng.random() < 0.4 else rng.choice([i for i in CO_B if i not in P3_GOOD])
        name = f"{rng.choice(CO_A)} {rng.choice(CO_B[industry])}"
        if name in seen:
            continue
        seen.add(name)
        country = rng.choices(list(CITIES), weights=[40, 12, 20, 7, 5, 5, 4, 4, 3])[0]
        employees = rng.choice([rng.randint(2, 10), rng.randint(22, 240), rng.randint(22, 240), rng.randint(600, 6000)])
        companies.append({"name": name, "industry": industry, "employees": employees, "country": country,
                          "city": rng.choice(CITIES[country]), "id": str(rng.randint(8_000_000_000, 8_999_999_999)),
                          "domain": f"{slug(name)}.example.{rng.choice(TLDS)}"})
    return companies


def build_p3():
    rng = random.Random(SEED + 1)
    names = Names(rng, P3_FEMALE, P3_MALE, P3_LAST, [(r[1], r[2]) for r in P3_NAMED])
    ids = set()

    def record_id():
        while True:
            value = str(rng.randint(100_000_000_000, 199_999_999_999))
            if value not in ids:
                ids.add(value)
                return value

    def crm_fields():
        created = datetime(2023, 1, 9, 9, 0) + timedelta(minutes=rng.randrange(0, 1_500_000))
        last = ""
        if rng.random() < 0.55:
            day = max(created.date() + timedelta(days=rng.randrange(0, 300)), created.date())
            last = min(day, date(2026, 12, 20)).strftime("%Y-%m-%d") + f" {rng.randint(8, 18):02d}:{rng.randrange(60):02d}"
        return [rng.choice(OWNERS),
                rng.choice(["Lead", "Lead", "Subscriber", "Marketing Qualified Lead", "Sales Qualified Lead", "Opportunity", "Customer", ""]),
                rng.choice(["", "", "", "New", "Open", "Attempted to Contact", "Unqualified"]),
                created.strftime("%Y-%m-%d %H:%M"), last]

    # the five best companies also have other contacts, so they are known companies
    best_companies = [{"name": r[0], "industry": r[4], "employees": int(r[5]), "country": r[6], "city": r[7],
                       "id": str(8_900_000_000 + i), "domain": f"{slug(r[0])}.example.com"} for i, r in enumerate(P3_NAMED[:5])]
    others = p3_companies(rng, 620, [r[0] for r in P3_NAMED])

    total = 2000 - len(P3_NAMED)
    duplicates = 70
    filler = []
    for i in range(total - duplicates):
        if i < 15:
            company = best_companies[i % 5]
        elif i < 15 + len(others):
            company = others[i - 15]
        elif rng.random() < 0.04:
            company = None
        else:
            company = rng.choice(others)
        first, last, _ = names.take()
        if company is None or wanted_p3(company):
            title = rng.choice(P3_OTHER)
        else:
            title = rng.choice(P3_OPS_SENIOR) if rng.random() < 0.3 else rng.choice(P3_OTHER)
        if rng.random() < 0.11:
            title = ""
        phone = PHONE if rng.random() < 0.3 else ""
        if company is None:
            values = ["", "", "", "", "", ""]
            city, email = "", f"{slug(first)}.{slug(last)}@mailbox.example.net"
        else:
            values = [company["name"], company["id"], company["domain"],
                      company["industry"] if rng.random() < 0.70 else "",
                      str(company["employees"]) if rng.random() < 0.62 else "",
                      company["country"] if rng.random() < 0.82 else ""]
            city = company["city"] if rng.random() < 0.6 else ""
            email = mail(first, last, company["domain"]) if rng.random() < 0.95 else ""
        filler.append([record_id(), first if rng.random() < 0.97 else "", last, email, phone, title] + crm_fields() + [city] + values)

    # duplicates: a second record for a person already there, slightly different
    for original in rng.sample([r for r in filler if r[3]], duplicates):
        copy = original[:]
        copy[0] = record_id()
        change = rng.choice(["upper-email", "no-title", "no-company-facts", "same"])
        if change == "upper-email":
            copy[3] = copy[3].capitalize()
        elif change == "no-title":
            copy[5] = ""
        elif change == "no-company-facts":
            copy[15] = copy[16] = copy[17] = ""
        copy[6:11] = crm_fields()
        filler.append(copy)

    rng.shuffle(filler)

    named = []
    for i, (company, first, last, title, industry, employees, country, city) in enumerate(P3_NAMED):
        if company:
            cid = best_companies[i]["id"] if i < 5 else str(8_950_000_000 + i)
            dom = f"{slug(company)}.example.com"
            email = mail(first, last, dom)
        else:
            cid, dom = "", ""
            email = f"{slug(first)}.{slug(last)}@mailbox.example.net"
        phone = PHONE if country == "United Kingdom" else ""
        named.append([record_id(), first, last, email, phone, title] + crm_fields() + [city, company, cid, dom, industry, employees, country])

    write_csv(HERE / "p3-hubspot.csv", [P3_HEADER] + spread(rng, filler, named), ",", "utf-8-sig")


# ---------------------------------------------------------------- seller 3 (p4)

P4_HEADER = ["Firma", "Vorname", "Nachname", "Position", "E-Mail", "Telefon", "Branche", "Mitarbeiter", "Land", "Ort", "Private Notizen"]

# company, first, last, title, industry, employees, country, town
P4_NAMED = [
    ("Klinikverbund Morgenau gGmbH", "Katharina", "Reuschenbach", "Personalleiterin", "Gesundheitswesen", "850", "Deutschland", "Morgenau"),
    ("Spedition Nordhagen GmbH", "Tobias", "Ellerkamp", "Head of HR", "Spedition", "320", "Deutschland", "Nordhagen"),
    ("Pflegedienste Auenhof GmbH", "Miriam", "Falkenrath", "Leiterin Personal", "Pflege", "240", "Deutschland", "Auenhof"),
    ("Rheinkai Logistik AG", "Sebastian", "Grothues", "HR Director", "Logistik", "600", "Deutschland", "Neuss"),
    ("Rehazentrum Silberbach GmbH", "Yasemin", "Kocabalkan", "Head of People & Culture", "Gesundheitswesen", "150", "Deutschland", "Silberbach"),
    ("Pixelhain Studio", "Jonas", "Pfeffinger", "Werkstudent Design", "Medien", "6", "Deutschland", "Berlin"),
    ("Sunridge Realty Inc.", "Ashley", "Morcombe", "Sales Agent", "Immobilien", "12", "USA", "Tampa"),
    ("Gartenbau Käselau", "Horst", "Käselau", "Inhaber / Gärtnermeister", "Gartenbau", "4", "Deutschland", "Uelzen"),
    ("Brusatti Moda S.p.A.", "Elena", "Brusatti", "Junior Marketing Specialist", "Mode", "4000", "Italien", "Mailand"),
    ("Aktenfix Software GmbH", "Pascal", "Windischhaber", "Vertriebsmitarbeiter", "Software", "25", "Österreich", "Linz"),
    ("Birkenfeld gGmbH", "Andrea", "Lohmüller", "Personalleiterin", "", "180", "Deutschland", "Birkenfeld"),
    ("Paketwerk Süd GmbH", "Stefan", "Ockenfels", "Leiter Personal", "Logistik", "", "Deutschland", "Augsburg"),
    ("Klinik am Lerchenberg", "Claudia", "Wernsdorfer", "Head of HR", "Gesundheitswesen", "420", "", ""),
    ("Fuhrwerk Transporte GmbH", "Murat", "Aslankaya", "", "Spedition", "210", "Deutschland", "Kassel"),
    ("", "Birgit", "Sonnleitner", "HR Director", "", "", "", ""),
    ("Deppermann GmbH", "Frank", "Deppermann", "Personalleiter", "", "", "Deutschland", "Minden"),
]

# company, industry, employees, country, town
P4_OTHERS = [
    ("Seniorenresidenz Abendrot GmbH", "Pflege", 130, "Deutschland", "Celle"),
    ("Kreisklinik Wiesengrund", "Gesundheitswesen", 2300, "Deutschland", "Wiesengrund"),
    ("Ambulante Pflege Herzweg", "Pflege", 35, "Deutschland", "Hamm"),
    ("Frachtkontor Ostwind GmbH", "Logistik", 480, "Deutschland", "Rostock"),
    ("Lagerhaus Gebrüder Stahnke", "Logistik", 60, "Deutschland", "Peine"),
    ("Bergland Spital AG", "Gesundheitswesen", 390, "Schweiz", "Chur"),
    ("Möbelhaus Wohnglück KG", "Einzelhandel", 210, "Deutschland", "Fulda"),
    ("Stadtwerke Quellstadt GmbH", "Energieversorgung", 540, "Deutschland", "Quellstadt"),
    ("Metallbau Funkenschlag GmbH", "Metallverarbeitung", 145, "Deutschland", "Witten"),
    ("Kanzlei Paragraf & Partner", "Rechtsberatung", 14, "Deutschland", "Bonn"),
    ("Softwareschmiede Nebelhorn", "Software", 75, "Deutschland", "Kempten"),
]

P4_TITLES_TARGET = ["Recruiterin", "Personalsachbearbeiter", "HR Assistant", "Werkstudent HR", "Payroll Specialist", "IT-Leiter",
                    "Head of Finance", "Pflegedienstleitung", "Fuhrparkleiter", "Einkaufsleiterin", "Geschäftsführer",
                    "Datenschutzbeauftragte", "Operations Manager", "Disponent", "Office Manager", "Quality Manager"]
P4_TITLES_ANY = P4_TITLES_TARGET + ["Personalleiterin", "Head of HR", "HR Manager"]
P4_FEMALE = ["Annika", "Britta", "Carolin", "Daniela", "Eva", "Frieda", "Hanna", "Ines", "Julia", "Kerstin", "Leonie", "Nele"]
P4_MALE = ["Alexander", "Benedikt", "David", "Erik", "Felix", "Hendrik", "Jan", "Karsten", "Matthias", "Niklas", "Oliver", "Timo"]
P4_LAST = ["Ahlgrimm", "Bockholt", "Dierksen", "Engelbrecht-Nau", "Fehrenkamp", "Gerstäcker", "Heuwinkel", "Jungbluth", "Kleeschulte",
           "Lindhorst", "Meerkötter", "Nordsiek", "Pohlmeyer", "Quandel", "Rademakers", "Siebrasse", "Tönnissen", "Uphoff", "Vahrenholt", "Wippermann"]
P4_NOTES = ["", "", "", "hat zwei Kinder, mittwochs früher weg", "war länger krank (Rücken)", "Geburtstag im März, mag Rotwein",
            "läuft Marathon", "in Scheidung, vorsichtig ansprechen", "Elternzeit bis Sommer", "duzt sich gern",
            "wohnt neben meinem Schwager", "Hund heißt Bruno", "privat Handy nur im Notfall", "Fan vom Handballverein"]


def wanted_p4(industry, employees, country):
    return industry in ("Gesundheitswesen", "Pflege", "Logistik", "Spedition") and 100 <= employees <= 1000 and country == "Deutschland"


def build_p4():
    rng = random.Random(SEED + 2)
    names = Names(rng, P4_FEMALE, P4_MALE, P4_LAST, [(r[1], r[2]) for r in P4_NAMED])
    female_only = {"Recruiterin", "Einkaufsleiterin", "Datenschutzbeauftragte", "Personalleiterin"}
    male_only = {"Personalsachbearbeiter", "Werkstudent HR", "Geschäftsführer", "IT-Leiter", "Fuhrparkleiter", "Disponent"}

    def row(company, industry, employees, country, town):
        first, last, woman = names.take()
        pool = P4_TITLES_TARGET if wanted_p4(industry, employees, country) else P4_TITLES_ANY
        excluded = male_only if woman else female_only
        title = rng.choice([t for t in pool if t not in excluded])
        return [company, first, last, title, mail(first, last, f"{slug(company)}.example.{random.Random(company).choice(TLDS)}"),
                PHONE if rng.random() < 0.6 else "", industry if rng.random() < 0.88 else "",
                str(employees) if rng.random() < 0.85 else "", country, town, rng.choice(P4_NOTES)]

    best = [(r[0], r[4], int(r[5]), r[6], r[7]) for r in P4_NAMED[:5]]
    pool = best + P4_OTHERS
    total = 60 - len(P4_NAMED)
    filler = [row(*(pool[i] if i < len(pool) else rng.choice(P4_OTHERS))) for i in range(total)]
    rng.shuffle(filler)

    named_notes = {"Reuschenbach": "hat eine pflegebedürftige Mutter", "Ellerkamp": "segelt am Wochenende",
                   "Pfeffinger": "sucht privat eine WG", "Lohmüller": "war im Herbst in Kur"}
    named = []
    for company, first, last, title, industry, employees, country, town in P4_NAMED:
        dom = f"{slug(company)}.example.com" if company else "mailbox.example.net"
        named.append([company, first, last, title, mail(first, last, dom), PHONE if country == "Deutschland" else "",
                      industry, employees, country, town, named_notes.get(last, "")])

    write_csv(HERE / "p4-germany.csv", [P4_HEADER] + spread(rng, filler, named), ",", "utf-8")


# ---------------------------------------------------------------- checks

def read(name, delimiter, encoding):
    text = (HERE / name).read_bytes().decode(encoding)
    return list(csv.reader(io.StringIO(text, newline=""), delimiter=delimiter))


def check():
    sheet = (HERE / "ANSWERS.md").read_text(encoding="utf-8")
    specs = [
        ("p2-trade-fair.csv", ";", "cp1252", 2, 180, ("Vorname", "Nachname", "Firma"),
         [(r[0], r[2], r[3], [r[4], r[5], r[6], r[7], r[10]]) for r in P2_NAMED],
         ["Position", "Abteilung", "Branche", "Anzahl Mitarbeiter", "Land"]),
        ("p3-hubspot.csv", ",", "utf-8-sig", 0, 2000, ("First Name", "Last Name", "Associated Company"),
         [(r[0], r[1], r[2], [r[3], r[4], r[5], r[6]]) for r in P3_NAMED],
         ["Job Title", "Industry", "Number of Employees", "Country/Region"]),
        ("p4-germany.csv", ",", "utf-8", 0, 60, ("Vorname", "Nachname", "Firma"),
         [(r[0], r[1], r[2], [r[3], r[4], r[5], r[6]]) for r in P4_NAMED],
         ["Position", "Branche", "Mitarbeiter", "Land"]),
    ]
    for name, delimiter, encoding, header_at, expected, keys, named, fact_columns in specs:
        table = read(name, delimiter, encoding)
        header = table[header_at]
        rows = [dict(zip(header, r)) for r in table[header_at + 1:] if any(r)]
        assert len(rows) == expected, (name, len(rows))
        counts = Counter((r[keys[0]], r[keys[1]]) for r in rows)
        for company, first, last, facts in named:
            assert counts[(first, last)] == 1, (name, first, last, counts[(first, last)])
            row = next(r for r in rows if (r[keys[0]], r[keys[1]]) == (first, last))
            assert row[keys[2]] == company, (name, first, last)
            assert [row[c] for c in fact_columns] == facts, (name, first, last)
            assert f"{first} {last}" in sheet, ("not on the answer sheet", first, last)
            assert company in sheet, ("company not on the answer sheet", company)
        print(f"{name}: {len(rows)} contact rows, {len(named)} named people checked")


if __name__ == "__main__":
    build_p2()
    build_p3()
    build_p4()
    check()
