"use client";

import type { ReactNode } from "react";
import type { ProfileForm as Form } from "@/lib/icp/form";
import { NOT_ENOUGH, type Proposal, type ProposalField } from "@/lib/icp/proposal";
import { MAX_BUYERS, MAX_INDUSTRIES, type Buyer } from "@/lib/icp/types";
import { countryName, sizeName } from "@/lib/leads/display";
import { COUNTRIES, INDUSTRIES, JOB_LEVELS, JOB_ROLES, SIZE_BANDS, type JobRole } from "@/lib/leads/vocab";
import { UI } from "../wording";
import { AddOne, button, ChipField } from "./ChipField";

// The proposed profile as a form. Under each field: the words of the description it rests on, or "not enough information".

const plain = (value: string) => value.replaceAll("_", " ");

function Field({ legend, evidence, children }: { legend: string; evidence: string; children: ReactNode }) {
  return (
    <fieldset className="min-w-0 bg-white px-4 py-3">
      <legend className="float-left w-full font-semibold">{legend}</legend>
      <div className="clear-both pt-1">
        {children}
        <p className="mt-2 border-t border-ink/15 pt-2 text-sm">
          {evidence === NOT_ENOUGH ? (
            <span className="italic">{UI.notEnough}</span>
          ) : (
            <>
              {UI.fromText}: <q className="break-words">{evidence}</q>
            </>
          )}
        </p>
      </div>
    </fieldset>
  );
}

export function ProfileForm({ proposal, form, onChange }: { proposal: Proposal; form: Form; onChange: (change: Partial<Form>) => void }) {
  const evidence = (field: ProposalField) => proposal[field].evidence;
  const setBuyer = (role: JobRole, change: Partial<Buyer>) => onChange({ buyers: form.buyers.map((b) => (b.role === role ? { ...b, ...change } : b)) });
  const freeRoles = JOB_ROLES.filter((role) => !form.buyers.some((b) => b.role === role));

  return (
    <div className="mt-3 flex flex-col gap-3">
      <Field legend={UI.profileIndustries} evidence={evidence("industries")}>
        <label className="mt-1 flex min-h-11 items-center gap-2 text-sm">
          <input type="checkbox" className="size-5" checked={form.anyIndustry} onChange={(e) => onChange({ anyIndustry: e.target.checked, ...(e.target.checked ? { industries: [] } : {}) })} />
          {UI.anyIndustry}
        </label>
        {!form.anyIndustry && (
          <ChipField name={UI.profileIndustries} options={INDUSTRIES} chosen={form.industries} onChange={(industries) => onChange({ industries })} addLabel={UI.addIndustry} show={plain} max={MAX_INDUSTRIES} />
        )}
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
          <div key={buyer.role} role="group" aria-label={`${UI.buyerOf} ${index + 1}: ${plain(buyer.role)}`} className="mt-2 border-l-4 border-teal pl-3">
            <div className="flex items-center justify-between gap-2">
              <p className="font-medium">{plain(buyer.role)}</p>
              <button type="button" className={button} aria-label={`${UI.remove} ${plain(buyer.role)}`} onClick={() => onChange({ buyers: form.buyers.filter((b) => b.role !== buyer.role) })}>
                {UI.remove}
              </button>
            </div>
            <ChipField
              name={`${UI.levels}: ${plain(buyer.role)}`}
              options={JOB_LEVELS}
              chosen={buyer.levels}
              onChange={(levels) => setBuyer(buyer.role, { levels })}
              addLabel={`${UI.addLevel}: ${plain(buyer.role)}`}
              show={plain}
              empty={UI.anyLevel}
            />
          </div>
        ))}
        {form.buyers.length < MAX_BUYERS && <AddOne label={UI.addBuyer} options={freeRoles} show={plain} onAdd={(role) => onChange({ buyers: [...form.buyers, { role, levels: [] }] })} />}
      </Field>

      <Field legend={UI.excludedIndustries} evidence={evidence("exclusions")}>
        <ChipField name={UI.excludedIndustries} options={INDUSTRIES} chosen={form.excludedIndustries} onChange={(excludedIndustries) => onChange({ excludedIndustries })} addLabel={UI.addExcluded} show={plain} />
      </Field>
    </div>
  );
}
