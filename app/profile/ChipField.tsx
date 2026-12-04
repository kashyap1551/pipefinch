"use client";

import { useState } from "react";
import { UI } from "../wording";

// Several values from a fixed list: the chosen ones as chips with a remove button, and a list to add one more.
// Adding takes a button, so that moving through the list with the arrow keys adds nothing.

// Each look names its colours once: two background classes on one element leave it to the style sheet which one wins.
const shape = "min-h-11 rounded-control border px-3 text-sm";
export const control = `${shape} border-edge bg-surface`;
export const button = `${control} font-semibold disabled:opacity-60`;
export const mainButton = `${shape} border-teal bg-teal font-semibold text-on-teal disabled:opacity-60`;

export function AddOne<T extends string>({ label, options, show, onAdd }: { label: string; options: readonly T[]; show: (value: T) => string; onAdd: (value: T) => void }) {
  const [next, setNext] = useState("");
  const pick = options.find((o) => o === next);
  return (
    <div className="mt-2 flex gap-2">
      <select aria-label={label} className={`${control} min-w-0 flex-1`} value={pick ?? ""} onChange={(e) => setNext(e.target.value)}>
        <option value="">{label}</option>
        {options.map((option) => (
          <option key={option} value={option}>
            {show(option)}
          </option>
        ))}
      </select>
      <button
        type="button"
        className={button}
        aria-label={`${UI.add}: ${label}`}
        disabled={!pick}
        onClick={() => {
          if (pick) onAdd(pick);
          setNext("");
        }}
      >
        {UI.add}
      </button>
    </div>
  );
}

/** The chosen values, each with a remove button. */
export function Chips<T extends string>({ name, chosen, onChange, show }: { name: string; chosen: readonly T[]; onChange: (chosen: T[]) => void; show: (value: T) => string }) {
  return (
    <ul aria-label={name} className="mt-1 flex flex-wrap gap-2">
      {chosen.map((value) => (
        <li key={value} className="flex items-center rounded-full border border-teal bg-paper pl-3 text-sm">
          <span className="break-words">{show(value)}</span>
          <button type="button" className="min-h-9 min-w-9 rounded-full text-base" aria-label={`${UI.remove} ${show(value)}`} onClick={() => onChange(chosen.filter((v) => v !== value))}>
            <span aria-hidden="true">×</span>
          </button>
        </li>
      ))}
    </ul>
  );
}

type Props<T extends string> = {
  /** Names the list of chosen values for screen readers. */
  name: string;
  options: readonly T[];
  chosen: readonly T[];
  onChange: (chosen: T[]) => void;
  addLabel: string;
  show: (value: T) => string;
  /** Said when nothing is chosen. */
  empty?: string;
};

export function ChipField<T extends string>({ name, options, chosen, onChange, addLabel, show, empty = UI.noneChosen }: Props<T>) {
  return (
    <>
      {chosen.length === 0 ? <p className="mt-1 text-sm">{empty}</p> : <Chips name={name} chosen={chosen} onChange={onChange} show={show} />}
      <AddOne label={addLabel} options={options.filter((o) => !chosen.includes(o))} show={show} onAdd={(value) => onChange([...chosen, value])} />
    </>
  );
}
