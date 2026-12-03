import type { Icp } from "@/lib/icp/types";
import { countryName, sizeName } from "@/lib/leads/display";
import { UI } from "./wording";

// A confirmed profile at a glance, so the user can see what a list is ranked against.

const plain = (value: string) => value.replaceAll("_", " ");

export function ProfileSummary({ icp, heading }: { icp: Icp; heading: string }) {
  const rows: [string, string][] = [
    [UI.profileIndustries, icp.industries.join(", ") || UI.anyIndustry],
    [UI.profileSizes, icp.sizeBands.map(sizeName).join(", ")],
    [UI.profileCountries, icp.hqCountries.map(countryName).join(", ")],
    [UI.profileBuyers, icp.buyers.map((b) => `${b.role ? plain(b.role) : UI.openBuyer}: ${b.levels.join(", ") || UI.profileBuyersAny}`).join(" · ")],
    ...(icp.exclusions.industries.length ? [[UI.excludedIndustries, icp.exclusions.industries.join(", ")] as [string, string]] : []),
  ];
  return (
    <section aria-labelledby="summary-heading" className="mt-6">
      <h2 id="summary-heading" className="text-lg font-semibold text-teal">
        {heading}
      </h2>
      <dl className="mt-2 bg-white px-4 py-3 text-sm">
        {rows.map(([term, value]) => (
          <div key={term} className="py-0.5">
            <dt className="inline font-medium">{term}: </dt>
            <dd className="inline break-words">{value}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
