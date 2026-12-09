import { useEffect, useRef, type RefObject } from "react";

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

let arriving = false;

/** For a move to a new list (PF-58): call before it, and the heading over that list takes the keyboard when it is drawn. */
export function focusNewHeading() {
  arriving = true;
}

/** The other half, in the heading itself (app/TopBar.tsx). A reload or a plain link forgets nothing and moves nothing. */
export function useNewHeading(heading: RefObject<HTMLElement | null>) {
  useEffect(() => {
    if (!arriving) return;
    arriving = false;
    heading.current?.focus({ preventScroll: true });
  }, [heading]);
}

/**
 * For a button whose result is drawn further down (PF-60): once the work ends, the result is scrolled into view and takes the
 * keyboard, unless the user has meanwhile put it somewhere else. Call the returned function with the button when it is pressed.
 */
export function useShowResult(busy: boolean, result: () => HTMLElement | null | undefined, block: ScrollLogicalPosition = "nearest") {
  const pressed = useRef<Element | null>(null);
  useEffect(() => {
    const button = pressed.current;
    if (!button || busy) return;
    pressed.current = null;
    const here = document.activeElement;
    if (here && here !== document.body && here !== button && !here.matches(":disabled, dialog")) return;
    const found = result();
    found?.scrollIntoView({ block });
    found?.focus({ preventScroll: true });
  });
  return (button: Element) => {
    pressed.current = button;
  };
}
