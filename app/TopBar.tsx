"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ThemeSwitch } from "./ThemeSwitch";
import { UI } from "./wording";

// On every page (app/layout.tsx): the name, the three places, and the theme. One row, on a phone too.

const PLACES: [href: string, label: string][] = [
  ["/start", UI.navStart],
  ["/workspace", UI.navWorkspace],
  ["/privacy", UI.navPrivacy],
];

export function TopBar() {
  const path = usePathname();
  return (
    <header className="border-b border-line bg-surface">
      <nav aria-label={UI.navName} className="column flex items-center justify-between gap-2 py-1 text-sm">
        <Link href="/" aria-current={path === "/" ? "page" : undefined} className="inline-flex min-h-11 items-center text-base font-bold">
          {UI.brand}
        </Link>
        <div className="flex items-center gap-2 sm:gap-4">
          {PLACES.map(([href, label]) => (
            <Link
              key={href}
              href={href}
              aria-current={path === href ? "page" : undefined}
              className="inline-flex min-h-11 items-center font-semibold text-teal underline-offset-4 aria-[current=page]:underline"
            >
              {label}
            </Link>
          ))}
          <ThemeSwitch />
        </div>
      </nav>
    </header>
  );
}
