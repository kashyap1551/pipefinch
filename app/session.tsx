"use client";

import { createContext, useContext, useState, type ReactNode } from "react";
import type { SkippedRow } from "@/lib/csv/import";
import type { Icp } from "@/lib/icp/types";
import type { Lead } from "@/lib/leads/types";

// What the screens share while the page stays open. It lives in React's memory: no cookie, no address. Moving between the pages by
// their links keeps it; reloading forgets it. The owner's access code is held here and NOWHERE else.
// (What is saved in the browser on purpose, ranked lists and drafts, is the workspace: lib/workspace/store.ts.)

export type Confirmed = { icp: Icp; description: string };
export type Imported = { leads: Lead[]; skipped: SkippedRow[]; ignored: string[]; run: number };

type Session = {
  accessCode: string;
  setAccessCode: (code: string) => void;
  confirmed: Confirmed | null;
  setConfirmed: (confirmed: Confirmed | null) => void;
  imported: Imported | null;
  setImported: (imported: Imported | null) => void;
};

const SessionContext = createContext<Session | null>(null);

export function SessionProvider({ children }: { children: ReactNode }) {
  const [accessCode, setAccessCode] = useState("");
  const [confirmed, setConfirmed] = useState<Confirmed | null>(null);
  const [imported, setImported] = useState<Imported | null>(null);
  return <SessionContext value={{ accessCode, setAccessCode, confirmed, setConfirmed, imported, setImported }}>{children}</SessionContext>;
}

export function useSession(): Session {
  const session = useContext(SessionContext);
  if (!session) throw new Error("useSession needs the SessionProvider of app/layout.tsx");
  return session;
}
