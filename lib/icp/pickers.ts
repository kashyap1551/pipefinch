import { plainName } from "../leads/display";
import { JOB_ROLES, type JobLevel, type JobRole } from "../leads/vocab";
import type { Buyer } from "./types";

// The rules of the profile form's pickers (PF-49): what is offered, what one choice adds, and what the keyboard does on a
// dropdown. Pure; safe to load in the browser.

/** What a picker still offers. `full`: the limit is reached, or everything is chosen already. */
export function offer<T extends string>(options: readonly T[], chosen: readonly T[], max = Number.POSITIVE_INFINITY): { options: T[]; full: boolean } {
  const left = chosen.length >= max ? [] : options.filter((option) => !chosen.includes(option));
  return { options: left, full: left.length === 0 };
}

/** The chosen values with the picked one at the end; null when the pick adds nothing. */
export function addPick<T extends string>(options: readonly T[], chosen: readonly T[], picked: string, max?: number): T[] | null {
  const value = offer(options, chosen, max).options.find((option) => option === picked);
  return value === undefined ? null : [...chosen, value];
}

/** A toggle: off when it was on, else on, at the end. */
export const toggle = <T>(chosen: readonly T[], value: T): T[] => (chosen.includes(value) ? chosen.filter((v) => v !== value) : [...chosen, value]);

// The keyboard on a closed dropdown. Some systems change a dropdown's value as soon as an arrow key or a letter is pressed,
// and here a changed value adds. So these keys only highlight: Enter or the space bar adds what is highlighted.

/** `pending`: the highlighted value. `typed` and `at`: the letters typed so far, and when the last one came. */
export type Keys = { pending: string | null; typed: string; at: number };
export const NO_KEYS: Keys = { pending: null, typed: "", at: 0 };

/** Letters typed further apart than this start a new search. */
const TYPING_MS = 1000;

const STEPS: Record<string, number> = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 };

/** `handled`: the browser must not act on the key itself. `add`: the value to add now. */
export function dropdownKey(state: Keys, key: string, choices: readonly { value: string; label: string }[], now: number): { state: Keys; add: string | null; handled: boolean } {
  const untouched = { state, add: null, handled: false };
  if (choices.length === 0) return untouched;
  const at = choices.findIndex((choice) => choice.value === state.pending);
  const highlight = (index: number) => ({ state: { ...NO_KEYS, pending: choices[Math.max(0, Math.min(index, choices.length - 1))].value }, add: null, handled: true });

  if (key in STEPS) return highlight(at < 0 ? 0 : at + STEPS[key]);
  if (key === "Home" || key === "PageUp") return highlight(0);
  if (key === "End" || key === "PageDown") return highlight(choices.length - 1);

  const typing = state.typed !== "" && now - state.at <= TYPING_MS;
  if (key === "Enter" || (key === " " && !typing)) return at < 0 ? untouched : { state: NO_KEYS, add: choices[at].value, handled: true };
  if (key === "Escape") return at < 0 ? untouched : { state: NO_KEYS, add: null, handled: true };
  if (key.length !== 1) return untouched;

  const typed = (typing ? state.typed : "") + key.toLowerCase();
  // One letter, or the same letter again, goes on to the next name that starts with it; more letters search from the top.
  const same = [...typed].every((letter) => letter === typed[0]);
  const wanted = same ? typed[0] : typed;
  const from = same ? at + 1 : 0;
  const found = choices.map((_, i) => choices[(from + i) % choices.length]).find((choice) => choice.label.toLowerCase().startsWith(wanted));
  return { state: { pending: found?.value ?? state.pending, typed, at: now }, add: null, handled: true };
}

// The buyers.

/** The levels the form offers, in the order it shows them, the most senior first. */
export const LEVEL_CHOICES: readonly JobLevel[] = ["owner", "cxo", "vp", "director", "manager", "partner", "senior", "entry"];

/** No longer offered (PF-50, the owner's decision). A profile that holds one still shows it, so that it can be turned off. */
export const RETIRED_LEVELS: readonly JobLevel[] = ["training", "unpaid"];

/** The level buttons of one buyer: the offered ones, then any retired one it holds. */
export const levelsShown = (held: readonly JobLevel[]): JobLevel[] => [...LEVEL_CHOICES, ...RETIRED_LEVELS.filter((level) => held.includes(level))];

/** In the list of departments to add, the entry for a buyer without one. */
export const NO_ROLE = "no role";
export type BuyerChoice = JobRole | typeof NO_ROLE;
export const BUYER_CHOICES: readonly BuyerChoice[] = [NO_ROLE, ...JOB_ROLES];

/** A buyer as it is added: no level yet; one without a department starts as an owner, because it needs owner or cxo. */
export const newBuyer = (choice: BuyerChoice): Buyer => (choice === NO_ROLE ? { role: null, levels: ["owner"] } : { role: choice, levels: [] });

export const capital = (words: string) => words.charAt(0).toUpperCase() + words.slice(1);
export const departmentName = (role: JobRole) => capital(plainName(role));
