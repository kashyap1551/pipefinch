"use client";

import { useRef, type ReactNode } from "react";
import { Icon } from "./icons";
import { useMenu } from "./Shell";
import { ThemeButton } from "./ThemeSwitch";
import { useNewHeading } from "./useFocusNext";
import { UI } from "./wording";

// Over every screen of the app: the page's title on the left, its main action on the right. On a phone, the menu button too.

export function TopBar({ title, children }: { title: string; children?: ReactNode }) {
  const { menuOpen, openMenu, badge } = useMenu();
  const heading = useRef<HTMLHeadingElement>(null);
  useNewHeading(heading);
  return (
    // On a computer a white pill as wide as a page's column (PF-55; app/globals.css).
    <header className="topbar">
      <div className="topbar-panel">
        <button type="button" className="icon-btn md:hidden" aria-label={UI.openMenu} aria-haspopup="dialog" aria-expanded={menuOpen} onClick={openMenu}>
          <Icon name="menu" />
        </button>
        <h1 ref={heading} tabIndex={-1} className="min-w-0 flex-1 truncate text-xl font-semibold tracking-tight">{title}</h1>
        {badge && <p className="badge badge-warning shrink-0 md:hidden">{badge === "own" ? UI.ownBadgeShort : UI.demoBadgeShort}</p>}
        {children}
        <ThemeButton />
      </div>
    </header>
  );
}
