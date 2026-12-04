"use client";

import { useSyncExternalStore } from "react";
import { isOwnComputer } from "@/lib/crm/webhook";

/** Whether this page runs on the user's own computer (localhost). While the page is made on the server: no. */
export function useOwnComputer(): boolean {
  return useSyncExternalStore(
    () => () => {}, // a page's address does not change under it
    () => isOwnComputer(location.hostname),
    () => false,
  );
}
