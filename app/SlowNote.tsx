"use client";

import { useEffect, useState } from "react";
import { UI } from "./wording";

// PF-106: under a button that waits for an answer. After a while it says that it is slow, and what to do.

export const SLOW_AFTER_MS = 8000;

function Waiting() {
  const [slow, setSlow] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setSlow(true), SLOW_AFTER_MS);
    return () => clearTimeout(timer);
  }, []);
  return slow ? (
    <p role="alert" className="font-medium">
      {UI.slowAnswer}
    </p>
  ) : null;
}

/** Put where the button's answer will be said. Nothing is shown unless `busy` lasts. */
export const SlowNote = ({ busy }: { busy: boolean }) => (busy ? <Waiting /> : null);
