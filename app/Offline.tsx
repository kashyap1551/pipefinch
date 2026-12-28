"use client";

import { useSyncExternalStore } from "react";
import { UI } from "./wording";

// PF-106: said on every screen while the browser has no connection, because a link may then open the browser's own error page.

function subscribe(listener: () => void) {
  window.addEventListener("online", listener);
  window.addEventListener("offline", listener);
  return () => {
    window.removeEventListener("online", listener);
    window.removeEventListener("offline", listener);
  };
}

export function Offline() {
  const offline = useSyncExternalStore(subscribe, () => !navigator.onLine, () => false);
  return offline ? (
    <p role="alert" className="notice mx-3 mt-2 font-medium">
      {UI.offline}
    </p>
  ) : null;
}
