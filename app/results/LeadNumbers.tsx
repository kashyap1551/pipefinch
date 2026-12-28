import type { Filters } from "@/lib/results/table";
import { fill } from "../fill";
import { Icon } from "../icons";
import { UI } from "../wording";
import type { LeadNumber } from "./numbers";

// The number cards of the Leads page. The first, the strong fits, is the page's one card filled with the accent. The cards of the
// two fits are buttons: they show those leads only (PF-106).

const FIT_OF: Partial<Record<LeadNumber["icon"], "high" | "medium">> = { check: "high", half: "medium" };

type Props = { numbers: readonly LeadNumber[]; fit: Filters["fit"]; onFit: (fit: "high" | "medium") => void; className: string };

export function LeadNumbers({ numbers, fit, onFit, className }: Props) {
  return (
    <ul className={`grid-cols-2 gap-3 lg:grid-cols-4 ${className}`}>
      {numbers.map(({ icon, value, label }, index) => {
        const filter = FIT_OF[icon];
        return (
          <li key={icon} className={`card relative flex min-w-0 items-center gap-3 px-4 py-3 md:py-2 max-sm:flex-col max-sm:items-start max-sm:gap-2 ${index === 0 ? "card-accent" : ""} ${filter && fit === filter ? "outline-2 outline-offset-2 outline-accent" : ""}`}>
            <span className="tile">
              <Icon name={icon} />
            </span>
            <p className="min-w-0">
              <span className="number">{value}</span> <span className="number-label">{label}</span>
            </p>
            {/* The whole card is the button; its words stay plain text above, so that they are read once. */}
            {filter && <button type="button" className="absolute inset-0 cursor-pointer rounded-[inherit]" aria-pressed={fit === filter} aria-label={fill(UI.showOnly, { what: `${value} ${label}` })} onClick={() => onFit(filter)} />}
          </li>
        );
      })}
    </ul>
  );
}
