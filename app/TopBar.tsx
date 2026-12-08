"use client";

import type { ReactNode } from "react";
import { Icon } from "./icons";
import { useMenu } from "./Shell";
import { ThemeButton } from "./ThemeSwitch";
import { UI } from "./wording";

// Over every screen of the app: the page's title on the left, its main action on the right. On a phone, the menu button too.

export function TopBar({ title, children }: { title: string; children?: ReactNode }) {
  const { menuOpen, openMenu } = useMenu();
  return (
    // Glass (PF-54; app/globals.css). On a computer a rounded panel as wide as a page's column.
    <header className="topbar">
      <div className="topbar-panel">
        <button type="button" className="icon-btn md:hidden" aria-label={UI.openMenu} aria-haspopup="dialog" aria-expanded={menuOpen} onClick={openMenu}>
          <Icon name="menu" />
        </button>
        <h1 className="min-w-0 flex-1 truncate text-xl font-semibold tracking-tight">{title}</h1>
        {children}
        <ThemeButton />
      </div>
    </header>
  );
}
