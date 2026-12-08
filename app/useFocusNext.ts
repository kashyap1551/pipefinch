import { useEffect, useRef } from "react";

/**
 * For a button that goes away when pressed (PF-56): say where the keyboard goes, and it gets there once the page is redrawn.
 * Without it the keyboard is left on nothing, and the user's place is lost.
 */
export function useFocusNext() {
  const next = useRef<(() => HTMLElement | null | undefined) | null>(null);
  useEffect(() => {
    const find = next.current;
    if (!find) return;
    next.current = null;
    find()?.focus();
  });
  return (find: () => HTMLElement | null | undefined) => {
    next.current = find;
  };
}

/**
 * For a button that is off while its work runs: the browser takes the keyboard away from it. When `busy` ends, the keyboard goes
 * to `back`, unless the user has meanwhile put it somewhere else. Call the returned function when the button is pressed.
 */
export function useFocusAfterWork(busy: boolean, back: () => HTMLElement | null | undefined) {
  const asked = useRef(false);
  useEffect(() => {
    if (!asked.current || busy) return;
    asked.current = false;
    const here = document.activeElement;
    if (!here || here === document.body || here.matches(":disabled, dialog")) back()?.focus();
  });
  return () => {
    asked.current = true;
  };
}
