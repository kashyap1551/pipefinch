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
    <header className="sticky top-0 z-20 flex h-topbar items-center gap-2 border-b border-line bg-surface px-2 md:px-4">
      <button type="button" className="icon-btn md:hidden" aria-label={UI.openMenu} aria-haspopup="dialog" aria-expanded={menuOpen} onClick={openMenu}>
        <Icon name="menu" />
      </button>
      <h1 className="min-w-0 flex-1 truncate text-lg font-semibold">{title}</h1>
      {children}
      <ThemeButton />
    </header>
  );
}
