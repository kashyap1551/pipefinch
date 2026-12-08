"use client";

import { useEffect, useRef, type ReactNode } from "react";

// A panel at the side of the page, as a modal <dialog> (https://developer.mozilla.org/docs/Web/HTML/Element/dialog): the browser
// keeps the keyboard inside it, closes it on Escape and puts the focus back where it was. It is always in the page, so that closing
// it can do the last of these.

type Props = {
  open: boolean;
  onClose: () => void;
  /** Names the panel for screen readers. */
  label: string;
  side?: "left" | "right";
  children: ReactNode;
};

export function Drawer({ open, onClose, label, side = "right", children }: Props) {
  const box = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = box.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    else if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog
      ref={box}
      aria-label={label}
      // The menu (the one drawer from the left) is the navy sidebar (app/globals.css, ".navy").
      className={side === "left" ? "navy drawer drawer-left" : "drawer"}
      // The browser sends this a moment after closing. A panel that has been opened again by then stays open.
      onClose={() => {
        if (open && !box.current?.open) onClose();
      }}
      // A press on the shaded page behind the panel lands on the dialog itself.
      onClick={(e) => {
        if (e.target === box.current) onClose();
      }}
    >
      {open && <div className="min-h-full">{children}</div>}
    </dialog>
  );
}
