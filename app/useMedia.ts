"use client";

import { useSyncExternalStore } from "react";

/** Whether the screen matches a media query. While the page is made on the server, and until the browser takes over: no. */
export function useMedia(query: string): boolean {
  return useSyncExternalStore(
    (changed) => {
      const list = matchMedia(query);
      list.addEventListener("change", changed);
      return () => list.removeEventListener("change", changed);
    },
    () => matchMedia(query).matches,
    () => false,
  );
}
