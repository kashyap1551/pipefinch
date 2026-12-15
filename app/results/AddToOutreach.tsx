import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useFocusNext } from "../useFocusNext";
import { UI } from "../wording";

// In a lead's panel: put the lead on the outreach board, or say it is there. The board is kept in this browser; nothing is sent.

/** `onAdd` answers false when the browser did not keep it: that is said here, where the press was (PF-61). */
export function AddToOutreach({ onBoard, onAdd }: { onBoard: boolean; onAdd: () => boolean }) {
  const [refused, setRefused] = useState(false);
  // The button goes once the lead is on the board: the keyboard goes to the link that takes its place.
  const link = useRef<HTMLAnchorElement>(null);
  const focusNext = useFocusNext();
  // PF-79: the sentence now has a second half and can wrap under the button, past the edge of the panel: it is brought into view.
  const problem = useRef<HTMLParagraphElement>(null);
  useEffect(() => {
    if (refused) problem.current?.scrollIntoView({ block: "nearest" });
  }, [refused]);
  return (
    <section aria-label={UI.navOutreach} className="flex flex-wrap items-center gap-x-3 gap-y-2">
      {onBoard ? (
        <>
          <span className="font-medium">{UI.onOutreach}</span>
          <Link ref={link} href="/outreach" className="text-link">
            {UI.navOutreach}
          </Link>
        </>
      ) : (
        <>
          <button
            type="button"
            className="btn"
            onClick={() => {
              focusNext(() => link.current);
              setRefused(!onAdd());
            }}
          >
            {UI.addToOutreach}
          </button>
          {refused && (
            <p ref={problem} role="alert" className="font-medium">
              {UI.saveFailed}
            </p>
          )}
        </>
      )}
    </section>
  );
}
