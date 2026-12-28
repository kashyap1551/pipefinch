import type { Metadata } from "next";
import { TopBar } from "../TopBar";
import { PLANS } from "./text";

import { UI } from "../wording";

export const metadata: Metadata = { title: PLANS.title, description: UI.describePlans };

// What Pipefinch could cost. To read only: no price button, no form, and the page sends nothing.
export default function PlansPage() {
  return (
    <>
      <TopBar title={PLANS.heading} />
      <main className="page page-narrow">
        <p className="notice font-medium">{PLANS.intro}</p>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          {PLANS.plans.map((plan, index) => (
            <section key={plan.heading} aria-labelledby={`plan-${index}`} className="card">
              <h2 id={`plan-${index}`} className="section-heading">
                {plan.heading}
              </h2>
              <ul className="mt-2 flex list-disc flex-col gap-2 pl-5">
                {plan.items.map((item) => (
                  <li key={item} className="break-words">
                    {item}
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
        <p className="card mt-3 break-words">{PLANS.own}</p>
      </main>
    </>
  );
}
