"use client";

import { useId, useRef, useState, type Ref, type RefObject } from "react";
import { addPick, dropdownKey, NO_KEYS, offer } from "@/lib/icp/pickers";
import { fill } from "../fill";
import { UI } from "../wording";

// Several values from a fixed list: the chosen ones as chips with a remove button, and under them a dropdown that adds what
// is picked at once. By keyboard the arrows only highlight, and Enter adds (lib/icp/pickers.ts).

// The looks of inputs and buttons are named once, in app/globals.css.
export const control = "input";
export const button = "btn";
export const mainButton = "btn-primary";

/** Tells screen readers what was added. It empties when that value is removed, so that adding it again is said again. */
export function Added<T extends string>({ value, chosen, show }: { value: T | null; chosen: readonly T[]; show: (value: T) => string }) {
  return (
    <p role="status" className="sr-only">
      {value !== null && chosen.includes(value) ? fill(UI.added, { name: show(value) }) : ""}
    </p>
  );
}

type AddProps<T extends string> = {
  label: string;
  options: readonly T[];
  chosen: readonly T[];
  show: (value: T) => string;
  /** Gets the chosen values with the new one at the end, and the new one. */
  onAdd: (chosen: T[], value: T) => void;
  max?: number;
  /** The dropdown itself, for what moves the focus to it. */
  ref?: Ref<HTMLSelectElement>;
};

export function AddOne<T extends string>({ label, options, chosen, show, onAdd, max, ref }: AddProps<T>) {
  const id = useId();
  const keys = useRef(NO_KEYS);
  const [pending, setPending] = useState<string | null>(null);
  const [last, setLast] = useState<T | null>(null);
  const open = offer(options, chosen, max);

  function forget() {
    keys.current = NO_KEYS;
    setPending(null);
  }

  function add(picked: string) {
    const next = addPick(options, chosen, picked, max);
    forget();
    if (!next) return;
    const value = next[next.length - 1];
    setLast(value);
    onAdd(next, value);
  }

  return (
    <>
      {/* At the limit the dropdown stays, with nothing to offer, so that the focus is not lost. */}
      <select
        ref={ref}
        aria-label={label}
        aria-describedby={open.full ? `${id}-full` : undefined}
        className="input mt-2 w-full"
        value={pending ?? ""}
        onChange={(e) => add(e.target.value)}
        onKeyDown={(e) => {
          if (e.altKey || e.ctrlKey || e.metaKey) return;
          const step = dropdownKey(keys.current, e.key, open.options.map((value) => ({ value, label: show(value) })), e.timeStamp);
          if (step.handled) e.preventDefault();
          keys.current = step.state;
          setPending(step.state.pending);
          if (step.add !== null) add(step.add);
        }}
        // Picking the highlighted entry with the pointer must still count as a change.
        onPointerDown={(e) => {
          forget();
          e.currentTarget.value = "";
        }}
        onBlur={forget}
      >
        <option value="">{label}</option>
        {open.options.map((option) => (
          <option key={option} value={option}>
            {show(option)}
          </option>
        ))}
      </select>
      {open.full && (
        <p id={`${id}-full`} className="text-muted">
          {UI.pickerFull}
        </p>
      )}
      <Added value={last} chosen={chosen} show={show} />
    </>
  );
}

type ChipsProps<T extends string> = {
  name: string;
  chosen: readonly T[];
  onChange: (chosen: T[]) => void;
  show: (value: T) => string;
  /** The field's picker: the focus goes there after a removal, as the pressed button is gone. */
  picker: RefObject<HTMLElement | null>;
};

/** The chosen values, each with a remove button. */
export function Chips<T extends string>({ name, chosen, onChange, show, picker }: ChipsProps<T>) {
  return (
    <ul aria-label={name} className="mt-1 flex flex-wrap gap-2">
      {chosen.map((value) => (
        <li key={value} className="flex min-w-0 items-center rounded-full bg-accent-soft pl-3 font-medium text-accent">
          <span className="break-words">{show(value)}</span>
          <button
            type="button"
            className="min-h-10 min-w-10 cursor-pointer rounded-full text-base"
            aria-label={`${UI.remove} ${show(value)}`}
            onClick={() => {
              onChange(chosen.filter((v) => v !== value));
              picker.current?.focus();
            }}
          >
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
};

export function ChipField<T extends string>({ name, options, chosen, onChange, addLabel, show }: Props<T>) {
  const picker = useRef<HTMLSelectElement>(null);
  return (
    <>
      {chosen.length === 0 ? <p className="mt-1 text-muted">{UI.noneChosen}</p> : <Chips name={name} chosen={chosen} onChange={onChange} show={show} picker={picker} />}
      <AddOne ref={picker} label={addLabel} options={options} chosen={chosen} show={show} onAdd={onChange} />
    </>
  );
}
