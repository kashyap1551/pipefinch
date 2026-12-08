import { Icon } from "../icons";
import type { LeadNumber } from "./numbers";

// The number cards of the Leads page. The first, the strong fits, is the page's one card filled with the accent.

export function LeadNumbers({ numbers, className }: { numbers: readonly LeadNumber[]; className: string }) {
  return (
    <ul className={`grid-cols-2 gap-3 lg:grid-cols-4 ${className}`}>
      {numbers.map(({ icon, value, label }, index) => (
        <li key={icon} className={`card flex min-w-0 items-center gap-3 px-4 py-3 md:py-2 max-sm:flex-col max-sm:items-start max-sm:gap-2 ${index === 0 ? "card-accent" : ""}`}>
          <span className="tile">
            <Icon name={icon} />
          </span>
          <p className="min-w-0">
            <span className="number">{value}</span> <span className="number-label">{label}</span>
          </p>
        </li>
      ))}
    </ul>
  );
}
