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
    // On a computer it stands on the canvas with no line under it, 18px from the window's top, and as wide as a page's column.
    <header className="sticky top-0 z-20 flex h-topbar items-center gap-2 border-b border-subtle bg-surface px-2 max-sm:h-13 md:mx-auto md:h-auto md:w-full md:max-w-304 md:border-b-0 md:bg-paper md:px-0 md:pt-4.5 md:pb-2.5">
      <button type="button" className="icon-btn md:hidden" aria-label={UI.openMenu} aria-haspopup="dialog" aria-expanded={menuOpen} onClick={openMenu}>
        <Icon name="menu" />
      </button>
      <h1 className="min-w-0 flex-1 truncate text-xl font-semibold tracking-tight">{title}</h1>
      {children}
      <ThemeButton />
    </header>
  );
}
