import type { Icp } from "@/lib/icp/types";
import { countryName, industryName, sizeName } from "@/lib/leads/display";
import { fill } from "./fill";
import { buyerLine } from "./profile/buyerNames";
import { UI } from "./wording";

// A confirmed profile at a glance, so the user can see what a list is ranked against.

export function ProfileSummary({ icp, heading }: { icp: Icp; heading: string }) {
  return (
    <section aria-labelledby="summary-heading" className="card mt-3">
      <h2 id="summary-heading" className="card-heading">
        {heading}
      </h2>
      <ProfileFacts icp={icp} className="mt-1 grid gap-x-6 gap-y-0.5 lg:grid-cols-2" />
    </section>
  );
}

/** A long list is named by its first entries, so that it does not push the leads off the screen (PF-106). */
const SHOWN = 10;
const shortList = (all: readonly string[]) => (all.length > SHOWN ? `${all.slice(0, SHOWN).join(", ")} ${fill(UI.andMore, { n: all.length - SHOWN })}` : all.join(", "));

/** The profile's points, one line each. */
export function ProfileFacts({ icp, className }: { icp: Icp; className: string }) {
  const rows: [string, string][] = [
    [UI.profileIndustries, icp.industries.map(industryName).join(", ") || UI.anyIndustry],
    [UI.profileSizes, icp.sizeBands.map(sizeName).join(", ")],
    [UI.profileCountries, icp.hqCountries.map(countryName).join(", ")],
    [UI.profileBuyers, icp.buyers.map(buyerLine).join(" · ")],
    ...(icp.exclusions.industries.length ? [[UI.excludedIndustries, icp.exclusions.industries.map(industryName).join(", ")] as [string, string]] : []),
    ...(icp.own ? [[UI.profileOwn, [icp.own.name, icp.own.website].filter(Boolean).join(" · ")] as [string, string]] : []),
    ...(icp.leaveOut?.length ? [[UI.profileLeaveOut, shortList(icp.leaveOut)] as [string, string]] : []),
    ...(icp.exclusions.titleKeywords.length ? [[UI.profileLeftOut, icp.exclusions.titleKeywords.join(", ")] as [string, string]] : []),
  ];
  return (
    <dl className={className}>
      {rows.map(([term, value]) => (
        <div key={term}>
          <dt className="inline text-muted">{term}: </dt>
          <dd className="inline break-words">{value}</dd>
        </div>
      ))}
    </dl>
  );
}
