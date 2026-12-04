"use client";

import { useRef, useState } from "react";
import { EXAMPLES, type Example, type ExampleId } from "@/lib/demo/examples";
import { emptyForm, formToIcp, proposalToForm, withPickedIndustries, type ProfileForm as Form, type RequiredField } from "@/lib/icp/form";
import { profileError } from "@/lib/icp/messages";
import { DESCRIPTION_MAX, DESCRIPTION_MIN, type Proposal } from "@/lib/icp/proposal";
import { MAX_INDUSTRIES, type Icp } from "@/lib/icp/types";
import { plainName } from "@/lib/leads/display";
import type { LeadList } from "@/lib/leads/source";
import type { Industry } from "@/lib/leads/vocab";
import type { Ranking } from "@/lib/ranking/rank";
import { OwnerAccess } from "../OwnerAccess";
import { post, type Problem } from "../post";
import { Results } from "../results/Results";
import { useSession } from "../session";
import { UI } from "../wording";
import { button, control, mainButton } from "./ChipField";
import { IndustryPicker } from "./IndustryPicker";
import { ProfileForm } from "./ProfileForm";

// Description → proposed profile (AI, or a fixed example), or an empty one → the user checks and confirms it → ranked leads with reasons.
// Industries the user picks beforehand take the place of the AI's. They are not part of what is sent for a proposal.

/** How many leads a search asks for without an access code: only demo leads can come back then. */
const DEMO_SIZE = 20;
/** With a code a search may be live, and each lead it returns costs a credit: the owner chooses, and starts low. */
const OWNER_SIZES = [1, 5, 10, 20] as const;

/**
 * `proposal` is null for a form the user fills in themselves; `picked` says the industries are the ones picked beforehand.
 * `set` is the example whose own invented leads a demo search ranks, when a proposal's description is one of the examples.
 */
type Shown = { source: "ai" | "example" | "own"; proposal: Proposal | null; form: Form; picked?: boolean; set?: ExampleId };
type Found = Ranking & { mode: LeadList["mode"]; set?: ExampleId; icp: Icp; description: string; run: number };

const FIELD_NAME: Record<RequiredField, string> = { industries: UI.profileIndustries, sizeBands: UI.profileSizes, hqCountries: UI.profileCountries, buyers: UI.profileBuyers, openBuyerLevels: UI.openBuyerNeeds };

/** Answers after which only the examples are left to try. */
const OFFERS_EXAMPLES = ["ai_off", "access", "daily_cap"];

/** A fixed example as the form shows it. */
const exampleShown = ({ id, proposal }: Example): Shown => ({ source: "example", proposal, form: proposalToForm(proposal), set: id });

export function ProfileBuilder({ startWith }: { startWith?: ExampleId }) {
  const { accessCode, confirmed, setConfirmed } = useSession();
  const start = EXAMPLES.find((e) => e.id === startWith);
  const [description, setDescription] = useState(start?.description ?? confirmed?.description ?? "");
  const [ownerSize, setOwnerSize] = useState<number>(5);
  const [picks, setPicks] = useState<Industry[]>([]);
  // The picks as they are when an answer arrives, not as they were when it was asked for.
  const picksNow = useRef<Industry[]>([]);
  const [shown, setShown] = useState<Shown | null>(() => (start ? exampleShown(start) : null));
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

  function chooseExample(example: Example) {
    setDescription(example.description);
    show(exampleShown(example));
  }

  function choosePicks(next: Industry[]) {
    picksNow.current = next;
    setPicks(next);
  }

  /** No AI and no request: the same form, with nothing in it but the picked industries. */
  function fillMyself() {
    show({ source: "own", proposal: null, form: withPickedIndustries(emptyForm(), picks) });
  }

  async function suggest() {
    show(null);
    if (description.trim().length < DESCRIPTION_MIN) return setProblem(profileError("bad_request"));
    const ticket = current.current;
    setBusy("suggest");
    const result = await post<{ ok: true; proposal: Proposal }>("/api/profile", { description }, accessCode);
    if (ticket !== current.current) return;
    setBusy(null);
    if (!result.ok) return setProblem(result.error);
    const mine = picksNow.current;
    const form = withPickedIndustries(proposalToForm(result.proposal), mine);
    setShown({ source: "ai", proposal: result.proposal, form, picked: mine.length > 0, set: EXAMPLES.find((e) => e.description === description)?.id });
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
    setConfirmed({ icp: read.icp, description });
    const ticket = ++current.current;
    setBusy("search");
    const size = accessCode.trim() ? ownerSize : DEMO_SIZE;
    const result = await post<Ranking & { ok: true; mode: LeadList["mode"] }>("/api/search", { icp: read.icp, size, demoSet: shown.set }, accessCode);
    if (ticket !== current.current) return;
    setBusy(null);
    if (!result.ok) return setSearchProblem(result.error);
    setFound({ ...result, set: shown.set, icp: read.icp, description, run: ticket });
  }

  return (
    <>
      <OwnerAccess />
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
          className="mt-1 w-full rounded-control border border-edge bg-surface p-3"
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

        <div className="mt-3">
          <IndustryPicker label={UI.knownIndustries} name={UI.knownIndustries} hint={UI.knownIndustriesNote} chosen={picks} onChange={choosePicks} show={plainName} max={MAX_INDUSTRIES} />
        </div>
        <button type="button" className={`${button} mt-3`} onClick={fillMyself}>
          {UI.fillMyself}
        </button>

        <p id="send-notice" className="notice mt-4 text-sm">
          {UI.sendNotice}
        </p>
        <button type="submit" aria-describedby="send-notice" disabled={busy === "suggest"} className={`${mainButton} mt-3`}>
          {busy === "suggest" ? UI.suggesting : UI.suggest}
        </button>
      </form>

      {problem && (
        <div className="notice mt-4">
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
        {found ? UI.leadsReady : !shown ? "" : shown.source === "own" ? UI.ownReady : UI.proposalReady}
      </p>

      {shown && (
        <section aria-labelledby="proposal-heading" className="mt-6">
          <h2 id="proposal-heading" className="section-heading">
            {UI.proposalHeading}
          </h2>
          <p className="mt-1 text-sm">{{ ai: UI.sourceAi, example: UI.sourceExample, own: UI.sourceOwn }[shown.source]}</p>
          {shown.proposal?.notes && (
            <p className="mt-1 text-sm break-words whitespace-pre-line">
              <span className="font-medium">{UI.aiNotes}: </span>
              {shown.proposal.notes}
            </p>
          )}
          <ProfileForm proposal={shown.proposal} industriesPicked={Boolean(shown.picked)} form={shown.form} onChange={change} />
          <p className="mt-3 text-sm">{UI.confirmNote}</p>
          {accessCode.trim() && (
            <label className="mt-2 block text-sm font-semibold">
              {UI.ownerSize}
              <select className={`${control} mt-1 block`} value={ownerSize} onChange={(e) => setOwnerSize(Number(e.target.value))}>
                {OWNER_SIZES.map((size) => (
                  <option key={size} value={size}>
                    {size}
                  </option>
                ))}
              </select>
            </label>
          )}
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
            <p className="notice mt-6 text-sm">
              {UI.notice} {found.set ? UI.demoForExample : UI.demoFit}
            </p>
          )}
          <Results
            key={found.run}
            ranked={found.ranked}
            excluded={found.excluded}
            listName={found.mode === "demo" ? UI.listName : UI.liveListName}
            excludedName={UI.excludedByYours}
            icp={found.icp}
            description={found.description}
            keepAs={found.mode}
          />
        </>
      )}
    </>
  );
}
