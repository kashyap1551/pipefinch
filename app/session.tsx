"use client";

import { createContext, useCallback, useContext, useState, type Dispatch, type ReactNode, type SetStateAction } from "react";
import type { Choice } from "@/lib/csv/import";
import type { ExampleId } from "@/lib/demo/examples";
import { FORM_KEY, isEmptyForm, type KeptForm } from "@/lib/icp/keptForm";
import type { Icp } from "@/lib/icp/types";
import type { Ranking } from "@/lib/ranking/rank";
import type { ListSlot, ListSource } from "@/lib/workspace/store";
import type { BuilderDraft } from "./profile/ProfileBuilder";
import type { DraftState } from "./results/LeadActions";
import type { LookupState } from "./results/lookupState";
import type { ResearchState } from "./results/ResearchPanel";

// What the screens share while the page stays open. It lives in React's memory: no cookie, no address. Moving between the pages by
// their links keeps it; reloading forgets it. The owner's access code is held here and NOWHERE else.
// (What is saved in the browser on purpose, ranked lists and drafts, is the workspace: lib/workspace/store.ts.)

export type Confirmed = { icp: Icp; description: string };
/** The file chosen on the import page: its text, held in memory only, and what the person said its columns are. */
export type Imported = { text: string; choice: Choice; /** Changes with every new reading, so that nothing picked for one reading carries over. */ run: number; /** The file's name, for the name of its saved list. */ fileName: string };

/** A ranked list as a screen shows it, wherever it came from. */
export type OpenList = Ranking & {
  /** A new list has a new key: nothing picked, found or drafted carries over to other people. */
  key: string;
  from: "example" | "search" | "saved" | "import";
  icp: Icp;
  description: string;
  listName: string;
  excludedName: string;
  profileHeading: string;
  /** Said above the list. */
  notes: string[];
  /** Saves this list as the profile's latest, saying where it came from. Not set for the example list or a saved one. */
  keepAs?: ListSource;
  /** Where this list is kept when it is not the profile's own search list: an imported file has its own entry among the saved lists. */
  slot?: ListSlot;
  /** A profile of the user's own was ranked against the invented demo leads and none came out Strong or Medium: the Low rows wait behind a button. */
  nothingFits?: boolean;
  /** The leads are real ones from a live search (just now, or saved from one). */
  live?: boolean;
  /** The example whose own invented leads this list ranks. Not set for any other list. */
  example?: ExampleId;
};

/** What has been done with the leads of one list: picked, looked up, drafted, researched. */
export type Work = { picked: ReadonlySet<string>; lookups: Record<string, LookupState>; drafts: Record<string, DraftState>; researches: Record<string, ResearchState> };
export const NO_WORK: Work = { picked: new Set(), lookups: {}, drafts: {}, researches: {} };

type Session = {
  accessCode: string;
  setAccessCode: (code: string) => void;
  confirmed: Confirmed | null;
  setConfirmed: (confirmed: Confirmed | null) => void;
  imported: Imported | null;
  setImported: (imported: Imported | null) => void;
  /** The list on the leads page. Undefined: nothing chosen yet, so the example list. Null: there is none. */
  list: OpenList | null | undefined;
  setList: Dispatch<SetStateAction<OpenList | null | undefined>>;
  workOf: (key: string) => Work;
  changeWork: (key: string, change: (work: Work) => Work) => void;
  /** The form of "Find leads" as it was left. */
  builder: BuilderDraft | null;
  setBuilder: (builder: BuilderDraft | null) => void;
  /** What the frame's live region says to a screen reader (app/Shell.tsx): the end of a search (PF-56). */
  said: string;
  say: (words: string) => void;
  /** Forgets everything but the access code. */
  reset: () => void;
};

const SessionContext = createContext<Session | null>(null);

let serial = 0;
/** PF-106: what was typed on "Find leads" is also kept for this tab, so that a reload does not lose it (lib/icp/keptForm.ts). */
function keepForm(draft: BuilderDraft | null) {
  const kept: KeptForm | null = draft && {
    description: draft.description,
    company: draft.company,
    picks: draft.picks,
    ...(draft.shown?.source === "example" ? { example: draft.shown.set } : {}),
    // The AI's proposal is not kept: without it its form would be shown as the person's own.
    form: draft.shown && draft.shown.source !== "ai" ? draft.shown.form : null,
  };
  try {
    if (!kept || isEmptyForm(kept)) sessionStorage.removeItem(FORM_KEY);
    else sessionStorage.setItem(FORM_KEY, JSON.stringify(kept));
  } catch {
    // A browser that does not allow it: the form is then kept only while the page is open.
  }
}

/** A number no list of this page has had. */
export const nextSerial = () => ++serial;

export function SessionProvider({ children }: { children: ReactNode }) {
  const [accessCode, setAccessCode] = useState("");
  const [confirmed, setConfirmed] = useState<Confirmed | null>(null);
  const [imported, setImported] = useState<Imported | null>(null);
  const [list, setList] = useState<OpenList | null | undefined>(undefined);
  const [work, setWork] = useState<Record<string, Work>>({});
  const [builder, holdBuilder] = useState<BuilderDraft | null>(null);
  const setBuilder = useCallback((next: BuilderDraft | null) => {
    holdBuilder(next);
    keepForm(next);
  }, []);
  const [said, say] = useState("");

  const changeWork = useCallback((key: string, change: (before: Work) => Work) => setWork((all) => ({ ...all, [key]: change(all[key] ?? NO_WORK) })), []);

  function reset() {
    setConfirmed(null);
    setImported(null);
    setList(undefined);
    setWork({});
    setBuilder(null);
  }

  return (
    <SessionContext value={{ accessCode, setAccessCode, confirmed, setConfirmed, imported, setImported, list, setList, workOf: (key) => work[key] ?? NO_WORK, changeWork, builder, setBuilder, said, say, reset }}>
      {children}
    </SessionContext>
  );
}

export function useSession(): Session {
  const session = useContext(SessionContext);
  if (!session) throw new Error("useSession needs the SessionProvider of app/layout.tsx");
  return session;
}
