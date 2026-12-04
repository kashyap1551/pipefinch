import Link from "next/link";
import { readSwitches } from "@/lib/config/switches";
import { DEMO_ICP } from "@/lib/demo/icp";
import { countryName, sizeName } from "@/lib/leads/display";
import { loadLeads } from "@/lib/leads/source";
import { rankLeads } from "@/lib/ranking/rank";
import { RankedList } from "../RankedList";
import { UI } from "../wording";

const PROFILE: [string, string][] = [
  [UI.profileIndustries, DEMO_ICP.industries.join(", ")],
  [UI.profileSizes, DEMO_ICP.sizeBands.map(sizeName).join(", ")],
  [UI.profileCountries, DEMO_ICP.hqCountries.map(countryName).join(", ")],
  [UI.profileBuyers, DEMO_ICP.buyers.map((b) => `${b.role ?? UI.openBuyer}: ${b.levels.join(", ")}`).join(" · ")],
  [UI.profileLeftOut, DEMO_ICP.exclusions.titleKeywords.join(", ")],
];

// Where the tool starts: the ways in, and an example ranking. There is no live search on this page, so these are always the invented
// demo leads, ranked against one invented profile.
export default async function Start() {
  const { leads } = await loadLeads(readSwitches(process.env));
  const { ranked, excluded } = rankLeads(leads, DEMO_ICP);

  return (
    <main className="page">
      <h1 className="text-3xl font-bold">{UI.title}</h1>
      <p className="notice mt-3">{UI.notice}</p>
      <p className="mt-3">
        <Link href="/profile" className="text-link">
          {UI.builderLink}
        </Link>
      </p>
      <p>
        <Link href="/import" className="text-link">
          {UI.importLink}
        </Link>
      </p>

      <section aria-labelledby="profile-heading" className="mt-6">
        <h2 id="profile-heading" className="section-heading">
          {UI.profileHeading}
        </h2>
        <dl className="card mt-2 text-sm">
          {PROFILE.map(([term, value]) => (
            <div key={term} className="py-0.5">
              <dt className="inline font-medium">{term}: </dt>
              <dd className="inline">{value}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section aria-labelledby="rule-heading" className="mt-6">
        <h2 id="rule-heading" className="section-heading">
          {UI.ruleHeading}
        </h2>
        <div className="card mt-2 text-sm">
          {[UI.ruleHigh, UI.ruleMedium, UI.ruleLow, UI.ruleEvidence].map((rule) => (
            <p key={rule} className="py-0.5">
              {rule}
            </p>
          ))}
        </div>
      </section>

      <RankedList ranked={ranked} excluded={excluded} listName={UI.listName} excludedName={UI.excludedHeading} />
    </main>
  );
}
