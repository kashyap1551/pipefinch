"use client";

import { useRef, type ReactNode } from "react";
import { clashingIndustries, type ProfileForm as Form } from "@/lib/icp/form";
import { BUYER_CHOICES, levelsShown, newBuyer, NO_ROLE, RETIRED_LEVELS, toggle, type BuyerChoice } from "@/lib/icp/pickers";
import { NOT_ENOUGH, type Proposal, type ProposalField } from "@/lib/icp/proposal";
import { allowsNoRole, MAX_BUYERS, MAX_EXCLUSIONS, MAX_INDUSTRIES, type Buyer } from "@/lib/icp/types";
import { countryName, industryName, sizeName } from "@/lib/leads/display";
import { COUNTRIES, SIZE_BANDS, type Industry } from "@/lib/leads/vocab";
import { UI } from "../wording";
import { buyerName, levelName } from "./buyerNames";
import { AddOne, ChipField } from "./ChipField";
import { IndustryPicker } from "./IndustryPicker";

// The profile as a form, proposed or empty. Under each field of a proposal: the words of the description it rests on, or
// "not enough information"; under industries the user picked beforehand, that they chose them. A form the user fills in has neither.

const choiceName = (choice: BuyerChoice) => buyerName(choice === NO_ROLE ? null : choice);

/** One buyer on a row: the department, and every level as a button that is on or off. */
function BuyerRow({ buyer, onChange, onRemove }: { buyer: Buyer; onChange: (levels: Buyer["levels"]) => void; onRemove: () => void }) {
  const name = choiceName(buyer.role ?? NO_ROLE);
  const missing = buyer.role === null ? !allowsNoRole(buyer.levels) && UI.openBuyerNeeds : buyer.levels.length === 0 && UI.anyLevel;
  return (
    <div role="group" aria-label={name} className="mt-2 border-t border-subtle pt-2">
      <div className="flex items-center justify-between gap-2">
        <p className="min-w-0 font-medium">{name}:</p>
        <button type="button" className="link min-h-10 cursor-pointer px-1 text-xs" aria-label={`${UI.remove} ${name}`} onClick={onRemove}>
          {UI.remove}
        </button>
      </div>
      <div className="flex flex-wrap gap-1.5">
        {levelsShown(buyer.levels).map((level) => (
          <button
            key={level}
            type="button"
            className="toggle"
            aria-pressed={buyer.levels.includes(level)}
            onClick={(e) => {
              // A retired level leaves the row when it is turned off: the focus goes to the button before it.
              if (RETIRED_LEVELS.includes(level)) (e.currentTarget.previousElementSibling as HTMLElement | null)?.focus();
              onChange(toggle(buyer.levels, level));
            }}
          >
            {levelName(level)}
          </button>
        ))}
      </div>
      {missing && <p className="mt-1 text-xs text-muted">{missing}</p>}
    </div>
  );
}

/** `evidence` null: nothing is said under the field. */
function Field({ legend, evidence, from, chosen, none = UI.notEnough, children }: { legend: string; evidence: string | null; /** PF-83: the page of the user's own website the quote is from. */ from?: string; chosen?: boolean; /** PF-106: said when the text names nothing for this field. */ none?: string; children: ReactNode }) {
  return (
    <fieldset className="card min-w-0">
      <legend className="float-left w-full font-semibold">{legend}</legend>
      <div className="clear-both pt-1">
        {children}
        {(chosen || evidence !== null) && (
          <p className="mt-2 border-t border-subtle pt-2 text-xs text-muted">
            {chosen ? (
              <span className="italic">{UI.chosenByYou}</span>
            ) : evidence === NOT_ENOUGH ? (
              <span className="italic">{none}</span>
            ) : (
              <>
                {from ? UI.fromWebsite : UI.fromText}: <q className="break-words">{evidence}</q>
                {from && <span className="break-all"> ({from})</span>}
              </>
            )}
          </p>
        )}
      </div>
    </fieldset>
  );
}

/** One warning for each industry that is in both lists. It is shown under both, and read out once (`announced`). */
function Clash({ industries, announced }: { industries: readonly Industry[]; announced?: boolean }) {
  return (
    <div role={announced ? "status" : undefined}>
      {industries.map((industry) => (
        <p key={industry} className="mt-2 border-l-4 border-warning pl-3 font-medium break-words">
          {UI.industryClash.replaceAll("{industry}", industryName(industry))}
        </p>
      ))}
    </div>
  );
}

type FormProps = {
  /** Null for a form the user fills in themselves. */
  proposal: Proposal | null;
  /** The industries are the ones the user picked before the proposal came. */
  industriesPicked: boolean;
  form: Form;
  onChange: (change: Partial<Form>) => void;
};

export function ProfileForm({ proposal, industriesPicked, form, onChange }: FormProps) {
  const evidence = (field: ProposalField) => ({ evidence: proposal?.[field].evidence ?? null, from: proposal?.[field].from });
  const clash = clashingIndustries(form);
  const setLevels = (role: Buyer["role"], levels: Buyer["levels"]) => onChange({ buyers: form.buyers.map((b) => (b.role === role ? { ...b, levels } : b)) });
  const buyerPicker = useRef<HTMLSelectElement>(null);

  return (
    <div className="mt-2 flex flex-col gap-2">
      <Field legend={UI.profileIndustries} {...evidence("industries")} chosen={industriesPicked}>
        <label className="mt-1 flex min-h-9 items-center gap-2">
          <input type="checkbox" className="size-4 accent-accent" checked={form.anyIndustry} onChange={(e) => onChange({ anyIndustry: e.target.checked, ...(e.target.checked ? { industries: [] } : {}) })} />
          {UI.anyIndustry}
        </label>
        {!form.anyIndustry && (
          <IndustryPicker label={UI.addIndustry} name={UI.profileIndustries} chosen={form.industries} onChange={(industries) => onChange({ industries })} show={industryName} max={MAX_INDUSTRIES} empty={UI.noneChosen} />
        )}
        <Clash industries={clash} />
      </Field>

      <Field legend={UI.profileSizes} {...evidence("sizeBands")}>
        <ChipField name={UI.profileSizes} options={SIZE_BANDS} chosen={form.sizeBands} onChange={(sizeBands) => onChange({ sizeBands })} addLabel={UI.addSize} show={sizeName} />
      </Field>

      <Field legend={UI.profileCountries} {...evidence("hqCountries")}>
        <ChipField name={UI.profileCountries} options={COUNTRIES} chosen={form.hqCountries} onChange={(hqCountries) => onChange({ hqCountries })} addLabel={UI.addCountry} show={countryName} />
      </Field>

      <Field legend={UI.profileBuyers} {...evidence("buyers")}>
        <p className="mt-1 text-muted">{UI.buyersHelp}</p>
        {form.buyers.length === 0 && <p className="mt-1 text-muted">{UI.noneChosen}</p>}
        {form.buyers.map((buyer) => (
          <BuyerRow
            key={buyer.role ?? NO_ROLE}
            buyer={buyer}
            onChange={(levels) => setLevels(buyer.role, levels)}
            onRemove={() => {
              onChange({ buyers: form.buyers.filter((b) => b.role !== buyer.role) });
              // The row and its "Remove" are gone: the keyboard goes on from the picker.
              buyerPicker.current?.focus();
            }}
          />
        ))}
        <AddOne
          ref={buyerPicker}
          label={UI.addBuyer}
          options={BUYER_CHOICES}
          chosen={form.buyers.map((b) => b.role ?? NO_ROLE)}
          show={choiceName}
          onAdd={(_, choice) => onChange({ buyers: [...form.buyers, newBuyer(choice)] })}
          max={MAX_BUYERS}
        />
      </Field>

      <Field legend={UI.excludedIndustries} {...evidence("exclusions")} none={UI.noneNamed}>
        <IndustryPicker label={UI.addExcluded} name={UI.excludedIndustries} chosen={form.excludedIndustries} onChange={(excludedIndustries) => onChange({ excludedIndustries })} show={industryName} max={MAX_EXCLUSIONS} empty={UI.noneChosen} />
        <Clash industries={clash} announced />
      </Field>
    </div>
  );
}
