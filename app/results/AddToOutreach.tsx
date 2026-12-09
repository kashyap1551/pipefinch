import Link from "next/link";
import { useRef } from "react";
import { useFocusNext } from "../useFocusNext";
import { UI } from "../wording";

// In a lead's panel: put the lead on the outreach board, or say it is there. The board is kept in this browser; nothing is sent.

export function AddToOutreach({ onBoard, onAdd }: { onBoard: boolean; onAdd: () => void }) {
  // The button goes once the lead is on the board: the keyboard goes to the link that takes its place.
  const link = useRef<HTMLAnchorElement>(null);
  const focusNext = useFocusNext();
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
        <button
          type="button"
          className="btn"
          onClick={() => {
            focusNext(() => link.current);
            onAdd();
          }}
        >
          {UI.addToOutreach}
        </button>
      )}
    </section>
  );
}
