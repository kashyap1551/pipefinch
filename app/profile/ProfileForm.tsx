"use client";

import type { ReactNode } from "react";
import { clashingIndustries, type ProfileForm as Form } from "@/lib/icp/form";
import { NOT_ENOUGH, type Proposal, type ProposalField } from "@/lib/icp/proposal";
import { MAX_BUYERS, MAX_EXCLUSIONS, MAX_INDUSTRIES, type Buyer } from "@/lib/icp/types";
import { countryName, plainName as plain, sizeName } from "@/lib/leads/display";
import { COUNTRIES, JOB_LEVELS, JOB_ROLES, SIZE_BANDS, type Industry, type JobRole } from "@/lib/leads/vocab";
import { UI } from "../wording";
import { AddOne, button, ChipField } from "./ChipField";
import { IndustryPicker } from "./IndustryPicker";

// The profile as a form, proposed or empty. Under each field of a proposal: the words of the description it rests on, or
// "not enough information"; under industries the user picked beforehand, that they chose them. A form the user fills in has neither.

/** In the list of roles to add, the entry for a buyer without a role. */
const NO_ROLE = "no role";
const buyerName = (role: Buyer["role"]) => (role ? plain(role) : UI.openBuyer);

/** `evidence` null: nothing is said under the field. */
function Field({ legend, evidence, chosen, children }: { legend: string; evidence: string | null; chosen?: boolean; children: ReactNode }) {
  return (
    <fieldset className="min-w-0 bg-white px-4 py-3">
      <legend className="float-left w-full font-semibold">{legend}</legend>
      <div className="clear-both pt-1">
        {children}
        {(chosen || evidence !== null) && (
          <p className="mt-2 border-t border-ink/15 pt-2 text-sm">
            {chosen ? (
              <span className="italic">{UI.chosenByYou}</span>
            ) : evidence === NOT_ENOUGH ? (
              <span className="italic">{UI.notEnough}</span>
            ) : (
              <>
                {UI.fromText}: <q className="break-words">{evidence}</q>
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
        <p key={industry} className="mt-2 border-l-4 border-orange pl-3 text-sm font-medium break-words">
          {UI.industryClash.replaceAll("{industry}", plain(industry))}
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
  const evidence = (field: ProposalField) => proposal?.[field].evidence ?? null;
  const clash = clashingIndustries(form);
  const setBuyer = (role: Buyer["role"], change: Partial<Buyer>) => onChange({ buyers: form.buyers.map((b) => (b.role === role ? { ...b, ...change } : b)) });
  const freeRoles = [...(form.buyers.some((b) => b.role === null) ? [] : [NO_ROLE]), ...JOB_ROLES.filter((role) => !form.buyers.some((b) => b.role === role))] as (JobRole | typeof NO_ROLE)[];
  // A buyer without a role starts as an owner: it needs owner or cxo.
  const addBuyer = (role: JobRole | typeof NO_ROLE) => onChange({ buyers: [...form.buyers, role === NO_ROLE ? { role: null, levels: ["owner"] } : { role, levels: [] }] });

  return (
    <div className="mt-3 flex flex-col gap-3">
      <Field legend={UI.profileIndustries} evidence={evidence("industries")} chosen={industriesPicked}>
        <label className="mt-1 flex min-h-11 items-center gap-2 text-sm">
          <input type="checkbox" className="size-5" checked={form.anyIndustry} onChange={(e) => onChange({ anyIndustry: e.target.checked, ...(e.target.checked ? { industries: [] } : {}) })} />
          {UI.anyIndustry}
        </label>
        {!form.anyIndustry && (
          <IndustryPicker label={UI.addIndustry} name={UI.profileIndustries} chosen={form.industries} onChange={(industries) => onChange({ industries })} show={plain} max={MAX_INDUSTRIES} empty={UI.noneChosen} />
        )}
        <Clash industries={clash} />
      </Field>

      <Field legend={UI.profileSizes} evidence={evidence("sizeBands")}>
        <ChipField name={UI.profileSizes} options={SIZE_BANDS} chosen={form.sizeBands} onChange={(sizeBands) => onChange({ sizeBands })} addLabel={UI.addSize} show={sizeName} />
      </Field>

      <Field legend={UI.profileCountries} evidence={evidence("hqCountries")}>
        <ChipField name={UI.profileCountries} options={COUNTRIES} chosen={form.hqCountries} onChange={(hqCountries) => onChange({ hqCountries })} addLabel={UI.addCountry} show={countryName} />
      </Field>

      <Field legend={UI.profileBuyers} evidence={evidence("buyers")}>
        {form.buyers.length === 0 && <p className="mt-1 text-sm">{UI.noneChosen}</p>}
        {form.buyers.map((buyer, index) => (
          <div key={buyer.role ?? NO_ROLE} role="group" aria-label={`${UI.buyerOf} ${index + 1}: ${buyerName(buyer.role)}`} className="mt-2 border-l-4 border-teal pl-3">
            <div className="flex items-center justify-between gap-2">
              <p className="min-w-0 font-medium">{buyerName(buyer.role)}</p>
              <button type="button" className={button} aria-label={`${UI.remove} ${buyerName(buyer.role)}`} onClick={() => onChange({ buyers: form.buyers.filter((b) => b.role !== buyer.role) })}>
                {UI.remove}
              </button>
            </div>
            <ChipField
              name={`${UI.levels}: ${buyerName(buyer.role)}`}
              options={JOB_LEVELS}
              chosen={buyer.levels}
              onChange={(levels) => setBuyer(buyer.role, { levels })}
              addLabel={`${UI.addLevel}: ${buyerName(buyer.role)}`}
              show={plain}
              empty={buyer.role ? UI.anyLevel : UI.openBuyerNeeds}
            />
          </div>
        ))}
        {form.buyers.length < MAX_BUYERS && <AddOne label={UI.addBuyer} options={freeRoles} show={(role) => (role === NO_ROLE ? UI.openBuyer : plain(role))} onAdd={addBuyer} />}
      </Field>

      <Field legend={UI.excludedIndustries} evidence={evidence("exclusions")}>
        <IndustryPicker label={UI.addExcluded} name={UI.excludedIndustries} chosen={form.excludedIndustries} onChange={(excludedIndustries) => onChange({ excludedIndustries })} show={plain} max={MAX_EXCLUSIONS} empty={UI.noneChosen} />
        <Clash industries={clash} announced />
      </Field>
    </div>
  );
}
