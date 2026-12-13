// INVENTED PAGES. Saved copies of the websites of the five companies of the US example, none of which exists (their addresses are
// reserved example domains). Used by the demo's company research and by the tests, in place of reading a real website.

type SitePages = { home: string; about: string; services: string; careers: string; news: string };

const NAV = `<nav><a href="/">Home</a> <a href="/about">About us</a> <a href="/services">Services</a> <a href="/careers">Careers</a> <a href="/news">News</a></nav>`;

const html = (title: string, ...paragraphs: string[]) => `<!doctype html><html><head><title>${title}</title></head><body>${NAV}<main><h1>${title}</h1>${paragraphs.map((p) => `<p>${p}</p>`).join("")}</main><footer>This company is invented.</footer></body></html>`;

/** The pages of one site, by path. */
const site = (name: string, pages: Record<keyof SitePages, readonly string[]>): Record<string, string> => ({
  "/": html(name, ...pages.home),
  "/about": html(`About ${name}`, ...pages.about),
  "/services": html("What we do", ...pages.services),
  "/careers": html("Careers", ...pages.careers),
  "/news": html("News", ...pages.news),
});

export const DEMO_SITES: Readonly<Record<string, Record<string, string>>> = {
  "samplefreight.example.com": site("Sample Freight", {
    home: ["Sample Freight hauls dry and refrigerated loads across Ohio and Indiana from our yard in Columbus.", "Our dispatchers build the next day's routes every afternoon on a shared spreadsheet."],
    about: ["We are a family company with 180 trucks.", "Most of our loads are short runs that start and end the same day, so one late pickup can move the whole afternoon."],
    services: ["Dry van and refrigerated haulage, with dedicated routes for grocery and building supply customers.", "Our customers get a call from dispatch when a truck is running late."],
    careers: ["We are hiring two account executives to grow our contract freight sales.", "We are also looking for a night dispatcher in Columbus."],
    news: ["In October we opened a second terminal in Toledo.", "It lets us serve northern Ohio without a long empty run from Columbus."],
  }),
  "examplelogistics.example.net": site("Example Logistics", {
    home: ["Example Logistics moves freight and stores it.", "We run three warehouses around Memphis and a fleet that delivers to stores across Tennessee and Mississippi."],
    about: ["Our operations team plans deliveries by zone.", "When a store changes its delivery window, a planner rebuilds the route for that zone by hand."],
    services: ["Warehousing, cross-docking and store delivery.", "Every store gets a two hour delivery window."],
    careers: ["We are hiring route planners and drivers for our new evening shift."],
    news: ["We launched a new tracking page where stores can see when their delivery will arrive."],
  }),
  "testcartage.example.org": site("Test Cartage", {
    home: ["Test Cartage carries bulk goods and building materials across Texas, Oklahoma and Louisiana."],
    about: ["We have grown by buying smaller carriers, and each depot still plans its own routes in its own way."],
    services: ["Flatbed, tanker and bulk haulage, with drivers based in 12 depots."],
    careers: ["We are hiring a business development representative to sell our new tanker service."],
    news: ["We raised new financing in September to replace our oldest tankers.", "Our new depot in Tulsa opens in January."],
  }),
  "demohaulage.example.com": site("Demo Haulage", {
    home: ["Demo Haulage hauls grain and farm equipment across the Canadian prairies from Winnipeg."],
    about: ["Harvest season triples our loads, and our two dispatchers work late to fit every farm into the week."],
    services: ["Grain hauling, equipment moves and winter road deliveries."],
    careers: ["We have no open positions right now. Send us your resume before the next harvest."],
    news: ["We welcomed a new head of operations in November, who joins us to change how we plan the week."],
  }),
  "dockside.example.net": site("Sample Dockside Software", {
    home: ["Sample Dockside Software makes yard and dock scheduling software for warehouses."],
    about: ["We are a team of 20 in Austin."],
    services: ["Dock appointments, gate check-in and yard maps in one place."],
    careers: ["We are hiring a sales development representative to help more warehouses find us."],
    news: ["We have partnered with a carrier network so that warehouses can see which trucks are on the way."],
  }),
};
