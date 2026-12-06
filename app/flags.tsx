"use client";

import { createContext, useContext, type ReactNode } from "react";

// What the server's switches were where the page was made, for the screens that depend on one. The root layout is the only place that
// reads the environment (tests/demoDefault.test.ts); it hands the answer down from here.

type Flags = { /** The server has AI switched on, so a profile can be suggested. */ aiOn: boolean };

const FlagsContext = createContext<Flags>({ aiOn: false });

export function FlagsProvider({ aiOn, children }: Flags & { children: ReactNode }) {
  return <FlagsContext value={{ aiOn }}>{children}</FlagsContext>;
}

export const useFlags = (): Flags => useContext(FlagsContext);
