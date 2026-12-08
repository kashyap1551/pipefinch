"use client";

import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";
import { industrySections, moveActive } from "@/lib/leads/industrySearch";
import type { Industry } from "@/lib/leads/vocab";
import { UI } from "../wording";
import { Added, Chips, control } from "./ChipField";

// Several industries, found by typing: the WAI-ARIA combobox with a list (https://www.w3.org/WAI/ARIA/apg/patterns/combobox/).
// The focus stays in the text box; the arrow keys highlight a name, Enter chooses it, Escape closes the list.
// Enter is always taken here: the box may stand in the description form, where Enter would otherwise send the text to the AI.

type Props = {
  label: string;
  /** Names the list of chosen values for screen readers. */
  name: string;
  chosen: readonly Industry[];
  onChange: (chosen: Industry[]) => void;
  show: (value: Industry) => string;
  max: number;
  /** A line under the label. */
  hint?: string;
  /** Said when nothing is chosen. */
  empty?: string;
  /** The label is the heading of the whole field, so the chosen ones come under it; else they come above the label. */
  labelIsHeading?: boolean;
};

export function IndustryPicker({ label, name, chosen, onChange, show, max, hint, empty, labelIsHeading }: Props) {
  const id = useId();
  const box = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState("");
  const [last, setLast] = useState<Industry | null>(null);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const full = chosen.length >= max;

  const listing = open && !full;
  const sections = listing ? industrySections(query, chosen) : [];
  const options = sections.flatMap((section) => section.industries);
  const expanded = options.length > 0;
  const highlighted = active >= 0 && active < options.length ? active : -1;
  const optionId = (index: number) => `${id}-option-${index}`;
  const activeId = highlighted >= 0 ? optionId(highlighted) : undefined;

  useEffect(() => {
    if (activeId) document.getElementById(activeId)?.scrollIntoView({ block: "nearest" });
  }, [activeId]);

  function close() {
    setOpen(false);
    setActive(-1);
  }

  function choose(industry: Industry) {
    onChange([...chosen, industry]);
    setLast(industry);
    setQuery("");
    close();
  }

  function onKeyDown(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      if (full) return;
      const step = e.key === "ArrowDown" ? 1 : -1;
      if (expanded) return setActive(moveActive(highlighted, step, options.length));
      setOpen(true);
      // Alt with the arrow opens the list without highlighting anything.
      const count = industrySections(query, chosen).flatMap((section) => section.industries).length;
      setActive(e.altKey ? -1 : moveActive(-1, step, count));
    } else if (e.key === "Enter") {
      e.preventDefault();
      if (highlighted >= 0) choose(options[highlighted]);
    } else if (e.key === "Escape") {
      e.preventDefault();
      if (open) close();
      else setQuery("");
    }
  }

  // Counted over all sections, in the order they are shown.
  const startOf = (section: number) => sections.slice(0, section).reduce((sum, s) => sum + s.industries.length, 0);

  // `underName`: the first of a group, which leaves room for the group's name above it when the list scrolls to it.
  const option = (industry: Industry, index: number, underName = false) => (
    <div
      key={industry}
      id={optionId(index)}
      role="option"
      aria-selected={index === highlighted}
      className={`flex min-h-9 cursor-pointer items-center px-3 py-1 break-words ${underName ? "scroll-mt-10" : ""} ${index === highlighted ? "bg-accent text-on-accent" : "hover:bg-accent-soft"}`}
      onClick={() => choose(industry)}
    >
      {show(industry)}
    </div>
  );

  // The chosen ones always stand above the box that adds them.
  const picked = chosen.length > 0 ? <Chips name={name} chosen={chosen} onChange={onChange} show={show} picker={box} /> : empty && <p className="mt-1 text-muted">{empty}</p>;

  return (
    <div className="mt-2 min-w-0">
      {!labelIsHeading && picked && <div className="mb-2">{picked}</div>}
      <label id={`${id}-label`} htmlFor={`${id}-input`} className="block font-semibold">
        {label}
      </label>
      {hint && (
        <p id={`${id}-hint`} className="text-muted">
          {hint}
        </p>
      )}
      {labelIsHeading && picked}
      <div className="relative mt-1">
        <input
          ref={box}
          id={`${id}-input`}
          type="text"
          role="combobox"
          aria-expanded={expanded}
          aria-controls={`${id}-list`}
          aria-autocomplete="list"
          aria-activedescendant={activeId}
          aria-describedby={[hint && `${id}-hint`, full && `${id}-full`].filter(Boolean).join(" ") || undefined}
          autoComplete="off"
          spellCheck={false}
          readOnly={full}
          placeholder={full ? "" : UI.pickerPlaceholder}
          className={`${control} search w-full`}
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setOpen(true);
            // With text, the first match is ready for Enter.
            setActive(e.target.value.trim() ? 0 : -1);
          }}
          onClick={() => setOpen(true)}
          onBlur={close}
          onKeyDown={onKeyDown}
        />
        {/* Pressing in the list must not take the focus from the box, or the list would close before the click. */}
        <div
          id={`${id}-list`}
          role="listbox"
          aria-labelledby={`${id}-label`}
          hidden={!expanded}
          className="absolute inset-x-0 z-10 mt-1 max-h-72 overflow-y-auto rounded-control border border-edge bg-raised shadow-lg"
          onMouseDown={(e) => e.preventDefault()}
        >
          {sections.map((section, number) =>
            section.label === null ? (
              section.industries.map((industry, index) => option(industry, startOf(number) + index))
            ) : (
              <div key={section.label} role="group" aria-labelledby={`${id}-group-${number}`}>
                <div id={`${id}-group-${number}`} role="presentation" className="border-t border-subtle bg-sunken px-3 py-1.5 text-xs font-semibold text-muted">
                  {section.label}
                </div>
                {section.industries.map((industry, index) => option(industry, startOf(number) + index, index === 0))}
              </div>
            ),
          )}
        </div>
      </div>
      <p role="status" className="text-muted">
        {listing && !expanded ? UI.pickerEmpty : ""}
      </p>
      {full && (
        <p id={`${id}-full`} className="text-muted">
          {UI.pickerFull}
        </p>
      )}
      <Added value={last} chosen={chosen} show={show} />
    </div>
  );
}
