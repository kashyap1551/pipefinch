"use client";

import { useRef, useState } from "react";
import { EXAMPLES, type Example, type ExampleId } from "@/lib/demo/examples";
import { formToIcp, proposalToForm, type ProfileForm as Form, type RequiredField } from "@/lib/icp/form";
import { profileError } from "@/lib/icp/messages";
import { DESCRIPTION_MAX, DESCRIPTION_MIN, type Proposal } from "@/lib/icp/proposal";
import type { LeadList } from "@/lib/leads/source";
import type { Ranking } from "@/lib/ranking/rank";
import { RankedList } from "../RankedList";
import { UI } from "../wording";
import { button, control, mainButton } from "./ChipField";
import { ProfileForm } from "./ProfileForm";

// Description → proposed profile (AI, or a fixed example) → the user checks and confirms it → ranked leads with reasons.

/** How many records a search from this page asks for. This page sends no access code, so only demo leads can come back. */
const SEARCH_SIZE = 20;

/** `set` is the example whose own invented leads a demo search ranks, when the description is one of the examples. */
type Shown = { source: "ai" | "example"; proposal: Proposal; form: Form; set?: ExampleId };
type Found = Ranking & { mode: LeadList["mode"]; set?: ExampleId };
type Problem = { kind: string; message: string };

const FIELD_NAME: Record<RequiredField, string> = { industries: UI.profileIndustries, sizeBands: UI.profileSizes, hqCountries: UI.profileCountries, buyers: UI.profileBuyers, openBuyerLevels: UI.openBuyerNeeds };

/** Answers after which only the examples are left to try. */
const OFFERS_EXAMPLES = ["ai_off", "access", "daily_cap"];

async function post<T>(url: string, body: unknown): Promise<({ ok: true } & T) | { ok: false; error: Problem }> {
  try {
    const response = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    return await response.json();
  } catch {
    return { ok: false, error: { kind: "request", message: UI.requestFailed } };
  }
}

export function ProfileBuilder() {
  const [description, setDescription] = useState("");
  const [shown, setShown] = useState<Shown | null>(null);
  const [problem, setProblem] = useState<Problem | null>(null);
  const [searchProblem, setSearchProblem] = useState<Problem | null>(null);
  const [missing, setMissing] = useState<RequiredField[]>([]);
  const [found, setFound] = useState<Found | null>(null);
  const [busy, setBusy] = useState<"suggest" | "search" | null>(null);
  // An answer that arrives after the user has moved on (picked an example, changed the profile) is dropped.
  const current = useRef(0);

  function clearSearch() {
    setFound(null);
    setSearchProblem(null);
    setMissing([]);
  }

  function show(next: Shown | null) {
    current.current++;
    setBusy(null);
    setProblem(null);
    clearSearch();
    setShown(next);
  }

  function chooseExample({ id, description: text, proposal }: Example) {
    setDescription(text);
    show({ source: "example", proposal, form: proposalToForm(proposal), set: id });
  }

  async function suggest() {
    show(null);
    if (description.trim().length < DESCRIPTION_MIN) return setProblem(profileError("bad_request"));
    const ticket = current.current;
    setBusy("suggest");
    const result = await post<{ proposal: Proposal }>("/api/profile", { description });
    if (ticket !== current.current) return;
    setBusy(null);
    if (!result.ok) return setProblem(result.error);
    setShown({ source: "ai", proposal: result.proposal, form: proposalToForm(result.proposal), set: EXAMPLES.find((e) => e.description === description)?.id });
  }

  function change(part: Partial<Form>) {
    current.current++;
    setBusy(null);
    clearSearch();
    setShown((s) => s && { ...s, form: { ...s.form, ...part } });
  }

  async function confirm() {
    if (!shown) return;
    clearSearch();
    const read = formToIcp(shown.form);
    if (!read.ok) return setMissing(read.missing);
    const ticket = ++current.current;
    setBusy("search");
    const result = await post<Found>("/api/search", { icp: read.icp, size: SEARCH_SIZE, demoSet: shown.set });
    if (ticket !== current.current) return;
    setBusy(null);
    if (!result.ok) return setSearchProblem(result.error);
    setFound({ ...result, set: shown.set });
  }

  return (
    <>
      <form
        className="mt-4"
        onSubmit={(e) => {
          e.preventDefault();
          void suggest();
        }}
      >
        <label htmlFor="description" className="block font-semibold">
          {UI.descriptionLabel}
        </label>
        <textarea
          id="description"
          className="mt-1 w-full rounded border border-ink/40 bg-white p-3"
          rows={5}
          maxLength={DESCRIPTION_MAX}
          aria-describedby="count"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
        />
        <p id="count" className="text-right text-sm">
          {description.length.toLocaleString("en-US")} / {DESCRIPTION_MAX.toLocaleString("en-US")} {UI.characters}
        </p>

        <label htmlFor="example" className="mt-2 block text-sm font-semibold">
          {UI.exampleLabel}
        </label>
        <select
          id="example"
          className={`${control} mt-1 w-full`}
          value={EXAMPLES.find((e) => e.description === description)?.id ?? ""}
          onChange={(e) => {
            const example = EXAMPLES.find((x) => x.id === e.target.value);
            if (example) chooseExample(example);
          }}
        >
          <option value="">{UI.exampleChoose}</option>
          {EXAMPLES.map((example) => (
            <option key={example.id} value={example.id}>
              {example.name}
            </option>
          ))}
        </select>

        <p id="send-notice" className="mt-4 border-l-4 border-orange bg-white px-4 py-3 text-sm">
          {UI.sendNotice}
        </p>
        <button type="submit" aria-describedby="send-notice" disabled={busy === "suggest"} className={`${mainButton} mt-3`}>
          {busy === "suggest" ? UI.suggesting : UI.suggest}
        </button>
      </form>

      {problem && (
        <div className="mt-4 border-l-4 border-orange bg-white px-4 py-3">
          <p role="alert" className="font-medium">
            {problem.message}
          </p>
          {OFFERS_EXAMPLES.includes(problem.kind) && (
            <ul aria-label={UI.examplesOffered} className="mt-2 flex flex-wrap gap-2">
              {EXAMPLES.map((example) => (
                <li key={example.id}>
                  <button type="button" className={button} onClick={() => chooseExample(example)}>
                    {example.name}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      <p role="status" className="sr-only">
        {found ? UI.leadsReady : shown ? UI.proposalReady : ""}
      </p>

      {shown && (
        <section aria-labelledby="proposal-heading" className="mt-6">
          <h2 id="proposal-heading" className="text-lg font-semibold text-teal">
            {UI.proposalHeading}
          </h2>
          <p className="mt-1 text-sm">{shown.source === "ai" ? UI.sourceAi : UI.sourceExample}</p>
          {shown.proposal.notes && (
            <p className="mt-1 text-sm break-words whitespace-pre-line">
              <span className="font-medium">{UI.aiNotes}: </span>
              {shown.proposal.notes}
            </p>
          )}
          <ProfileForm proposal={shown.proposal} form={shown.form} onChange={change} />
          <p className="mt-3 text-sm">{UI.confirmNote}</p>
          <button type="button" disabled={busy === "search"} className={`${mainButton} mt-2`} onClick={() => void confirm()}>
            {busy === "search" ? UI.confirming : UI.confirm}
          </button>
          {missing.length > 0 && (
            <p role="alert" className="mt-2 font-medium">
              {UI.missingIntro}: {missing.map((field) => FIELD_NAME[field]).join(", ")}
            </p>
          )}
          {searchProblem && (
            <p role="alert" className="mt-2 font-medium">
              {searchProblem.message}
            </p>
          )}
        </section>
      )}

      {found && (
        <>
          {found.mode === "demo" && (
            <p className="mt-6 border-l-4 border-orange bg-white px-4 py-3 text-sm">
              {UI.notice} {found.set ? UI.demoForExample : UI.demoFit}
            </p>
          )}
          <RankedList ranked={found.ranked} excluded={found.excluded} listName={found.mode === "demo" ? UI.listName : UI.liveListName} excludedName={UI.excludedByYours} />
        </>
      )}
    </>
  );
}
