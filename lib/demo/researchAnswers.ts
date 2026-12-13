import type { BriefAnswer } from "../research/brief";
import type { SignalsAnswer, SignalType } from "../research/signals";

// WRITTEN BY HAND. No AI made any of this. For each invented company (lib/demo/researchSites.ts), what a model could have
// answered; the demo runs it through the same checks as a real answer, and tests/demoResearch.test.ts fails if one sentence
// does not pass. The briefs are written for the offer of the US example (route-planning software).

type Source = "" | "about" | "services" | "careers" | "news";

function answers(host: string) {
  const url = (page: Source) => `https://${host}/${page}`;
  return {
    signal: (type: SignalType, page: Source, quote: string) => ({ type, quote, url: url(page) }),
    fact: (text: string, page: Source, quote: string) => ({ text, quote, url: url(page) }),
  };
}

export type DemoAnswer = { signals: SignalsAnswer; brief: BriefAnswer };

const freight = answers("samplefreight.example.com");
const logistics = answers("examplelogistics.example.net");
const cartage = answers("testcartage.example.org");
const haulage = answers("demohaulage.example.com");
const dockside = answers("dockside.example.net");

export const DEMO_ANSWERS: Readonly<Record<string, DemoAnswer>> = {
  "samplefreight.example.com": {
    signals: {
      signals: [
        freight.signal("hiring_sales", "careers", "We are hiring two account executives to grow our contract freight sales."),
        freight.signal("expansion", "news", "In October we opened a second terminal in Toledo."),
        freight.signal("hiring", "careers", "We are also looking for a night dispatcher in Columbus."),
      ],
    },
    brief: {
      whatTheyDo: [
        freight.fact("Sample Freight hauls dry and refrigerated loads across Ohio and Indiana.", "", "Sample Freight hauls dry and refrigerated loads across Ohio and Indiana"),
        freight.fact("Most of their loads are short runs that start and end the same day.", "about", "Most of our loads are short runs that start and end the same day"),
      ],
      pains: [
        freight.fact("Building routes on a shared spreadsheet may get harder with a second terminal to plan from.", "", "Our dispatchers build the next day's routes every afternoon on a shared spreadsheet."),
        freight.fact("One late pickup may upset the whole afternoon, so someone has to plan it again.", "about", "one late pickup can move the whole afternoon"),
      ],
      questions: [
        "How long does it take your dispatchers to build the routes for the next day?",
        "What has changed in route planning since the Toledo terminal opened?",
        "What happens to the afternoon when one pickup runs late?",
        "How often does a truck still make a long empty run?",
        "Who would need to agree before you tried a new way to plan routes?",
      ],
      openers: [
        freight.fact("You opened a second terminal in Toledo in October. How do your dispatchers plan across both yards?", "news", "In October we opened a second terminal in Toledo."),
        freight.fact("You are hiring account executives to grow contract freight. When those loads arrive, who plans the extra routes?", "careers", "We are hiring two account executives to grow our contract freight sales."),
      ],
    },
  },
  "examplelogistics.example.net": {
    signals: {
      signals: [
        logistics.signal("new_product", "news", "We launched a new tracking page where stores can see when their delivery will arrive."),
        logistics.signal("hiring", "careers", "We are hiring route planners and drivers for our new evening shift."),
      ],
    },
    brief: {
      whatTheyDo: [logistics.fact("Example Logistics stores freight and delivers it to stores across Tennessee and Mississippi.", "", "We run three warehouses around Memphis and a fleet that delivers to stores across Tennessee and Mississippi.")],
      pains: [
        logistics.fact("Planning a zone again by hand may take time whenever a store changes its window.", "about", "a planner rebuilds the route for that zone by hand"),
        logistics.fact("Now that stores can see arrival times, a late route may be noticed sooner.", "news", "stores can see when their delivery will arrive"),
      ],
      questions: [
        "How does a planner change a route when a store moves its window?",
        "How often do delivery windows change on the same day?",
        "What will the evening shift change about the way you plan zones?",
        "Where do the arrival times on your tracking page come from?",
        "Which part of planning takes the longest?",
      ],
      openers: [
        logistics.fact("You launched a tracking page for your stores. How close are its times to when the trucks arrive?", "news", "We launched a new tracking page where stores can see when their delivery will arrive."),
        logistics.fact("You are hiring route planners for an evening shift. What is hardest about planning those routes?", "careers", "We are hiring route planners and drivers for our new evening shift."),
      ],
    },
  },
  "testcartage.example.org": {
    signals: {
      signals: [
        cartage.signal("hiring_sales", "careers", "We are hiring a business development representative to sell our new tanker service."),
        cartage.signal("funding", "news", "We raised new financing in September to replace our oldest tankers."),
        cartage.signal("expansion", "news", "Our new depot in Tulsa opens in January."),
      ],
    },
    brief: {
      whatTheyDo: [
        cartage.fact("Test Cartage carries bulk goods and building materials across Texas, Oklahoma and Louisiana.", "", "Test Cartage carries bulk goods and building materials across Texas, Oklahoma and Louisiana."),
        cartage.fact("Their drivers are based in 12 depots.", "services", "with drivers based in 12 depots"),
      ],
      pains: [
        cartage.fact("With each depot planning its own routes, trucks from two depots may cover the same road half empty.", "about", "each depot still plans its own routes in its own way"),
        cartage.fact("A new depot may add one more way of planning to bring into line.", "news", "Our new depot in Tulsa opens in January."),
      ],
      questions: [
        "How does each depot plan its routes today?",
        "Who sees the routes of all the depots together?",
        "How will the Tulsa depot plan its routes in its first week?",
        "Where do you see the most empty miles?",
        "What did you have to change the last time you bought a carrier?",
      ],
      openers: [
        cartage.fact("Your depot in Tulsa opens in January. Will it plan routes its own way, like the others?", "news", "Our new depot in Tulsa opens in January."),
        cartage.fact("You raised financing in September to replace your oldest tankers. Is route planning part of the same project?", "news", "We raised new financing in September to replace our oldest tankers."),
      ],
    },
  },
  "demohaulage.example.com": {
    signals: { signals: [haulage.signal("new_leader", "news", "We welcomed a new head of operations in November, who joins us to change how we plan the week.")] },
    brief: {
      whatTheyDo: [haulage.fact("Demo Haulage hauls grain and farm equipment across the Canadian prairies.", "", "Demo Haulage hauls grain and farm equipment across the Canadian prairies")],
      pains: [haulage.fact("Two dispatchers may struggle to fit every farm into the week when harvest triples the loads.", "about", "our two dispatchers work late to fit every farm into the week")],
      questions: [
        "How do your two dispatchers plan a week at harvest?",
        "What happens when a farm is not ready for a pickup?",
        "How do winter roads change a route?",
        "What does your new head of operations want to change first?",
        "How much of the week has to be planned again after Monday?",
      ],
      openers: [
        haulage.fact("You have a new head of operations who joined to change how you plan the week. What is first on the list?", "news", "We welcomed a new head of operations in November"),
        haulage.fact("Harvest season triples your loads. How early do your dispatchers start planning for it?", "about", "Harvest season triples our loads"),
      ],
    },
  },
  "dockside.example.net": {
    signals: {
      signals: [
        dockside.signal("hiring_sales", "careers", "We are hiring a sales development representative to help more warehouses find us."),
        dockside.signal("partnership", "news", "We have partnered with a carrier network so that warehouses can see which trucks are on the way."),
      ],
    },
    brief: {
      whatTheyDo: [
        dockside.fact("Sample Dockside Software makes dock scheduling software for warehouses.", "", "Sample Dockside Software makes yard and dock scheduling software for warehouses."),
        dockside.fact("They are a team of 20 in Austin.", "about", "We are a team of 20 in Austin."),
      ],
      pains: [dockside.fact("Knowing that a truck is on the way may not tell their customers when it will arrive.", "news", "warehouses can see which trucks are on the way")],
      questions: [
        "How do your customers find out when a truck will arrive?",
        "What do warehouses ask for that you do not offer yet?",
        "How does the carrier network tell you where its trucks are?",
        "What will your new sales hire sell first?",
        "Where would route planning fit next to dock scheduling?",
      ],
      openers: [
        dockside.fact("You partnered with a carrier network so warehouses can see trucks on the way. Do your customers ask when they will arrive?", "news", "We have partnered with a carrier network"),
        dockside.fact("You are hiring in sales so that more warehouses find you. Which warehouses do you want to reach first?", "careers", "to help more warehouses find us"),
      ],
    },
  },
};
