"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { createContext, useContext, useEffect, useId, useState, type ReactNode } from "react";
import { boardCounts } from "@/lib/workspace/board";
import { Drawer } from "./Drawer";
import { Icon, type IconName } from "./icons";
import { Offline } from "./Offline";
import { useSession } from "./session";
import { UI } from "./wording";
import { useWorkspace } from "./workspace/useWorkspace";

// The frame around every screen of the app: a sidebar with its places, which on a phone is a drawer behind a menu button
// (app/TopBar.tsx). The first page, "/", stands outside it.

const PLACES: { href: string; label: string; icon: IconName }[] = [
  { href: "/start", label: UI.navFind, icon: "search" },
  { href: "/results", label: UI.navLeads, icon: "leads" },
  { href: "/workspace", label: UI.navSaved, icon: "saved" },
  { href: "/outreach", label: UI.navOutreach, icon: "outreach" },
  { href: "/import", label: UI.navImport, icon: "upload" },
  { href: "/settings", label: UI.navSettings, icon: "settings" },
];

/** `badge`: whose list is on screen, for the top bar of a phone, where the sidebar is behind the menu. */
const MenuContext = createContext<{ menuOpen: boolean; openMenu: () => void; badge: "demo" | "own" | null }>({ menuOpen: false, openMenu: () => {}, badge: null });
/** For the top bar's menu button. */
export const useMenu = () => useContext(MenuContext);

/** How many there are in a place, where the page already knows: the open list's leads, the saved lists, the leads on the board. */
function useCounts(path: string | null): Partial<Record<string, number>> {
  const { list } = useSession();
  const saved = useWorkspace();
  return {
    // PF-106: beside one's own file, the example's count of leads could be taken for one's own.
    "/results": path === "/import" && list?.from === "example" ? undefined : list?.ranked.length,
    "/workspace": saved?.workspace.profiles.length,
    "/outreach": saved ? boardCounts(saved.workspace, []).total : undefined,
  };
}

type SidebarProps = { path: string | null; badge: "demo" | "own" | null; onGo?: () => void; onClose?: () => void };

function Sidebar({ path, badge, onGo, onClose }: SidebarProps) {
  const counts = useCounts(path);
  const id = useId();
  return (
    <nav aria-label={UI.navName} className="side flex min-h-full flex-col">
      <div className="navy side-panel flex flex-1 flex-col gap-1">
      <div className="mb-3 flex items-center justify-between gap-2">
        <Link href="/" onClick={onGo} className="inline-flex min-h-10 items-center gap-2.5 rounded-control px-2.5 text-base font-semibold tracking-tight">
          <span className="logo">
            <Icon name="mark" />
          </span>
          {UI.brand}
        </Link>
        {onClose && (
          <button type="button" className="icon-btn" aria-label={UI.closeMenu} onClick={onClose}>
            <Icon name="close" />
          </button>
        )}
      </div>
      <ul className="flex flex-col gap-1">
        {PLACES.map(({ href, label, icon }) => {
          const count = counts[href];
          const countId = count ? `${id}${href}` : undefined;
          return (
            <li key={href} className="relative">
              <Link href={href} onClick={onGo} aria-current={path === href ? "page" : undefined} aria-describedby={countId} className="nav-item">
                <Icon name={icon} />
                {label}
              </Link>
              {/* Beside the link, not in it: the link's name stays the place's name. */}
              {countId && (
                <span id={countId} className="nav-count">
                  {count}
                </span>
              )}
            </li>
          );
        })}
      </ul>
      <div className="mt-auto flex flex-col gap-2 pt-2">
        <Link href="/privacy" onClick={onGo} aria-current={path === "/privacy" ? "page" : undefined} className="nav-item">
          <Icon name="lock" />
          {UI.navPrivacy}
        </Link>
        {badge && <p className="badge badge-warning ml-3 self-start">{badge === "own" ? UI.ownBadge : UI.demoBadge}</p>}
      </div>
      </div>
    </nav>
  );
}

type Props = {
  footer: ReactNode;
  /** True while no live data is switched on. */
  demo: boolean;
  children: ReactNode;
};

export function Shell({ footer, demo, children }: Props) {
  const path = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);
  const close = () => setMenuOpen(false);
  const { said, say, list } = useSession();
  // PF-106: with a list from the person's own file on screen, "Demo data" would be said of their own contacts.
  const badge = list?.ranked[0]?.lead.source === "csv" ? "own" : demo ? "demo" : null;
  // Once the user has moved on, the words are taken back, so that they are not read again as part of another page.
  useEffect(() => {
    if (path !== "/results") say("");
  }, [path, say]);

  if (path === "/") {
    return (
      <div className="site flex min-h-dvh flex-col">
        {children}
        {footer}
      </div>
    );
  }

  return (
    <MenuContext value={{ menuOpen, openMenu: () => setMenuOpen(true), badge }}>
      <div className="flex min-h-dvh">
        <div className="app-side sticky top-0 hidden h-dvh w-sidebar shrink-0 overflow-y-auto md:block">
          <Sidebar path={path} badge={badge} />
        </div>
        <div className="app-column flex min-w-0 flex-1 flex-col">
          <Offline />
          {children}
          {footer}
          {/* Always there, so that a screen reader hears words that are put into it. */}
          <p role="status" data-announcer className="sr-only">
            {said}
          </p>
        </div>
      </div>
      <Drawer open={menuOpen} onClose={close} label={UI.menuName} side="left">
        <div className="flex h-dvh flex-col">
          <Sidebar path={path} badge={badge} onGo={close} onClose={close} />
        </div>
      </Drawer>
    </MenuContext>
  );
}
