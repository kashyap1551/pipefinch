// Small line icons, drawn here: no icon library and no image request. Decoration only: the words next to them (or the button's
// label) carry the meaning.

const PATHS = {
  search: "M11 4a7 7 0 1 0 0 14a7 7 0 0 0 0-14zM20 20l-4-4",
  leads: "M4 6h16M4 12h16M4 18h16",
  saved: "M6 3h12v18l-6-4-6 4z",
  outreach: "M3 6l2 2 3-4M3 16l2 2 3-4M12 7h9M12 17h9",
  upload: "M12 16V4M7 9l5-5 5 5M4 20h16",
  settings: "M4 7h10M18 7h2M4 17h2M10 17h10M16 5v4M8 15v4",
  menu: "M4 6h16M4 12h16M4 18h16",
  close: "M6 6l12 12M18 6L6 18",
  theme: "M12 3a9 9 0 1 0 0 18a9 9 0 0 0 0-18zM12 3v18",
  lock: "M6 11h12v10H6zM9 11V7a3 3 0 0 1 6 0v4",
  /** Pipefinch's own mark: two rings. */
  mark: "M12 4a8 8 0 1 0 0 16a8 8 0 0 0 0-16zM12 8.5a3.5 3.5 0 1 0 0 7a3.5 3.5 0 0 0 0-7z",
  check: "M12 3a9 9 0 1 0 0 18a9 9 0 0 0 0-18zM8 12.5l2.8 2.8L16 9.8",
  half: "M12 3a9 9 0 1 0 0 18a9 9 0 0 0 0-18zM8 12h8",
  people: "M9 4.5a3.5 3.5 0 1 0 0 7a3.5 3.5 0 0 0 0-7zM2.5 20c.8-3.5 3.4-5.5 6.5-5.5s5.7 2 6.5 5.5M16 4.5a3.5 3.5 0 0 1 0 7M18 14.8c1.9.7 3.1 2.5 3.5 5.2",
} as const;

export type IconName = keyof typeof PATHS;

export function Icon({ name }: { name: IconName }) {
  return (
    <svg aria-hidden="true" focusable="false" viewBox="0 0 24 24" className="size-4.5 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
      <path d={PATHS[name]} />
    </svg>
  );
}
