"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { EXAMPLES, type Example, type ExampleId } from "@/lib/demo/examples";
import { emptyForm, formToIcp, proposalToForm, withPickedIndustries, type ProfileForm as Form, type RequiredField } from "@/lib/icp/form";
import { FORM_KEY, parseKeptForm } from "@/lib/icp/keptForm";
import { profileError, SITE_NOTES, type SiteState } from "@/lib/icp/messages";
import { DESCRIPTION_MAX, DESCRIPTION_MIN, type Proposal } from "@/lib/icp/proposal";
import { domainOf, leaveOutDropped, MAX_LEAVE_OUT, withOwnCompany } from "@/lib/icp/ownCompany";
import { MAX_INDUSTRIES } from "@/lib/icp/types";
import { industryName } from "@/lib/leads/display";
import type { LeadList } from "@/lib/leads/source";
import type { Industry } from "@/lib/leads/vocab";
import type { Ranking } from "@/lib/ranking/rank";
import type { TitleRead } from "@/lib/ranking/titleService";
import { logTitles } from "@/lib/ranking/titleLog";
import { browserStorage, saveRanking } from "@/lib/workspace/store";
import { Consent } from "../Consent";
import { useFlags } from "../flags";
import { fill } from "../fill";
import { OwnerAccess } from "../OwnerAccess";
import { post, type Problem } from "../post";
import { SlowNote } from "../SlowNote";
import { useMedia } from "../useMedia";
import { focusNewHeading, useFocusAfterWork } from "../useFocusNext";
import { nextSerial, useSession } from "../session";
import { searchSaid } from "../results/numbers";
import { changeWorkspace } from "../workspace/useWorkspace";
import { UI } from "../wording";
import { Linked } from "../Linked";
import { IndustryPicker } from "./IndustryPicker";
import { ProfileForm } from "./ProfileForm";

// "Find leads". Left: the description → a proposed profile (AI, or a fixed example), or an empty one. Right: the profile, which the
// user checks and changes. The bar below confirms it; the ranked leads then open on the leads page.
// Industries the user picks beforehand take the place of the AI's. They are not part of what is sent for a proposal.

/** How many leads a search asks for without an access code: only demo leads can come back then. */
const DEMO_SIZE = 20;
/** With a code a search may be live, and each lead it returns costs a credit: the owner chooses, and starts low. */
const OWNER_SIZES = [1, 5] as const; // PF-41: a live search asks for at most 5 records

/**
 * `proposal` is null for a form the user fills in themselves; `picked` says the industries are the ones picked beforehand.
 * `set` is the example whose own invented leads a demo search ranks, when a proposal's description is one of the examples.
 */
type Shown = { source: "ai" | "example" | "own"; proposal: Proposal | null; form: Form; picked?: boolean; set?: ExampleId; /** PF-83: what became of the website the user gave. */ site?: SiteState };
/** The form as it was left, kept while the page stays open. */
export type BuilderDraft = { description: string; picks: Industry[]; shown: Shown | null; company: Company };
/** PF-83: what the user typed about their own company, as text; it is turned into the profile's own fields when they confirm. */
type Company = { name: string; website: string; leaveOut: string };

const FIELD_NAME: Record<RequiredField, string> = { industries: UI.profileIndustries, sizeBands: UI.profileSizes, hqCountries: UI.profileCountries, buyers: UI.profileBuyers, openBuyerLevels: UI.openBuyerNeeds };

/** Answers after which only the examples are left to try. */
const OFFERS_EXAMPLES = ["ai_off", "access", "daily_cap"];

/** What this tab kept under a key; nothing where the browser does not allow the question. */
function readSession(key: string): string | null {
  try {
    return sessionStorage.getItem(key);
  } catch {
    return null;
  }
}

/** A fixed example as the form shows it. */
const exampleShown = ({ id, proposal }: Example): Shown => ({ source: "example", proposal, form: proposalToForm(proposal), set: id });

/**
 * Without AI on the server (the public demo) nothing can suggest a profile, so the page does not offer to: it leads with the
 * examples, then filling the form in, then ranking one's own CSV list.
 */
export function ProfileBuilder({ startWith, forList }: { startWith?: ExampleId; forList?: boolean }) {
  const { aiOn } = useFlags();
  const router = useRouter();
  const { accessCode, confirmed, setConfirmed, imported, setList, builder, setBuilder, say } = useSession();
  // PF-106: the person came from their own file, and it is still held: confirming goes back to it.
  const ownList = Boolean(forList && imported);
  const start = EXAMPLES.find((e) => e.id === startWith);
  const left = start ? null : builder;
  const [description, setDescription] = useState(start?.description ?? left?.description ?? confirmed?.description ?? "");
  const [ownerSize, setOwnerSize] = useState<number>(5);
  const [company, setCompany] = useState<Company>(
    () => left?.company ?? { name: confirmed?.icp.own?.name ?? "", website: confirmed?.icp.own?.website ?? "", leaveOut: (confirmed?.icp.leaveOut ?? []).join("\n") },
  );
  const [picks, setPicks] = useState<Industry[]>(left?.picks ?? []);
  // The picks as they are when an answer arrives, not as they were when it was asked for.
  const picksNow = useRef<Industry[]>(picks);
  const [shown, setShown] = useState<Shown | null>(() => (start ? exampleShown(start) : (left?.shown ?? null)));
  const [problem, setProblem] = useState<Problem | null>(null);
  const [searchProblem, setSearchProblem] = useState<Problem | null>(null);
  const [missing, setMissing] = useState<RequiredField[]>([]);
  const [busy, setBusy] = useState<"suggest" | "search" | null>(null);
  // An answer that arrives after the user has moved on (picked an example, changed the profile, left the page) is dropped.
  const current = useRef(0);
  useEffect(() => {
    const ticket = current;
    return () => void ticket.current++;
  }, []);

  // PF-106: after a reload nothing is in memory: what this tab kept is put back. It is read before the line below writes over it.
  const fresh = !left && !start;
  const restored = useRef(false);
  useEffect(() => {
    if (restored.current || !fresh) return;
    restored.current = true;
    const kept = parseKeptForm(readSession(FORM_KEY));
    if (!kept) return;
    queueMicrotask(() => {
      setDescription(kept.description);
      setCompany(kept.company);
      picksNow.current = kept.picks;
      setPicks(kept.picks);
      const example = EXAMPLES.find((e) => e.id === kept.example);
      if (example) setShown({ ...exampleShown(example), ...(kept.form ? { form: kept.form } : {}) });
      else if (kept.form) setShown({ source: "own", proposal: null, form: kept.form });
    });
  }, [fresh]);

  useEffect(() => setBuilder({ description, picks, shown, company }), [description, picks, shown, company, setBuilder]);

  // Both buttons are off while their work runs; when it ends without leaving the page, the keyboard goes back to the one pressed.
  const suggestButton = useRef<HTMLButtonElement>(null);
  const confirmButton = useRef<HTMLButtonElement>(null);
  const backToSuggest = useFocusAfterWork(busy === "suggest", () => suggestButton.current);
  const backToConfirm = useFocusAfterWork(busy === "search", () => confirmButton.current);

  /** An empty website is fine; one that is typed must be a web address. */
  const websiteOk = !company.website.trim() || domainOf(company.website) !== null;
  const dropped = leaveOutDropped(company.leaveOut);
  const wide = useMedia("(width >= 64rem)"); // Tailwind's `lg`, from where the two columns show
  // PF-106: "More" opens by itself when something in it is filled; after that the person's own press counts.
  const hasMore = Boolean(company.name || company.website || company.leaveOut || picks.length);
  const [moreOpen, setMoreOpen] = useState<boolean | null>(null);

  function clearSearch() {
    setSearchProblem(null);
    setMissing([]);
  }

  /** The leads of a search belong to the profile they were searched with: a new or changed profile takes them away. */
  const dropSearch = () => setList((list) => (list?.from === "search" ? null : list));

  function show(next: Shown | null) {
    current.current++;
    setBusy(null);
    setProblem(null);
    clearSearch();
    dropSearch();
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
    if (!websiteOk) return setProblem({ kind: "bad_request", message: UI.websiteBad });
    const ticket = current.current;
    backToSuggest();
    setBusy("suggest");
    // PF-83: the user's own website, when given, is read by the server for the proposal.
    const website = company.website.trim();
    const result = await post<{ ok: true; proposal: Proposal; site?: SiteState }>("/api/profile", { description, ...(website ? { website } : {}) }, accessCode);
    if (ticket !== current.current) return;
    setBusy(null);
    if (!result.ok) return setProblem(result.error);
    const mine = picksNow.current;
    const form = withPickedIndustries(proposalToForm(result.proposal), mine);
    setShown({ source: "ai", proposal: result.proposal, form, picked: mine.length > 0, set: EXAMPLES.find((e) => e.description === description)?.id, site: result.site });
  }

  function change(part: Partial<Form>) {
    current.current++;
    setBusy(null);
    clearSearch();
    dropSearch();
    setShown((s) => s && { ...s, form: { ...s.form, ...part } });
  }

  /** The profile as confirmed, or null with the page saying what is still wrong. */
  function readConfirmed() {
    if (!shown) return null;
    clearSearch();
    if (!websiteOk) {
      setSearchProblem({ kind: "bad_request", message: UI.websiteBad });
      return null;
    }
    const read = formToIcp(shown.form);
    if (!read.ok) {
      setMissing(read.missing);
      return null;
    }
    // PF-83: the company's own words go into the confirmed profile, so a saved list keeps them with the rest.
    const icp = withOwnCompany(read.icp, company);
    setConfirmed({ icp, description });
    return icp;
  }

  /** PF-106: nothing is searched and nothing is sent; the file's leads are ranked on the import page. */
  function confirmForList() {
    if (!readConfirmed()) return;
    router.push("/import");
  }

  async function confirm() {
    const icp = readConfirmed();
    if (!icp || !shown) return;
    const ticket = ++current.current;
    backToConfirm();
    say("");
    setBusy("search");
    const size = accessCode.trim() ? ownerSize : DEMO_SIZE;
    const result = await post<Ranking & { ok: true; mode: LeadList["mode"]; realLeadsLeft?: number | null; titlesRead?: TitleRead[] }>("/api/search", { icp, size, demoSet: shown.set }, accessCode);
    if (ticket !== current.current) return;
    setBusy(null);
    if (!result.ok) return setSearchProblem(result.error);
    const demo = result.mode === "demo";
    // PF-84: the job titles the AI read are kept in this browser, for the owner to review (Settings). Never in a request, never fails the search.
    if (result.titlesRead) logTitles(browserStorage(), result.titlesRead);
    // A real search costs credits, so its list is saved in the browser NOW, before the move to the Leads page: a reload there must not lose it (PF-41).
    changeWorkspace((workspace) => saveRanking(workspace, { icp, description, source: result.mode, ranked: result.ranked, excluded: result.excluded }, new Date()));
    setList({
      key: `search-${nextSerial()}`,
      from: "search",
      ranked: result.ranked,
      excluded: result.excluded,
      icp,
      description,
      listName: demo ? UI.listName : UI.liveListName,
      excludedName: UI.excludedByYours,
      profileHeading: UI.resultsProfile,
      // Real leads left this month: only for a live search, and only when the server knows the number.
      notes: demo ? [`${UI.notice} ${shown.set ? UI.demoForExample : UI.demoFit}`] : typeof result.realLeadsLeft === "number" ? [fill(UI.leadsLeft, { n: result.realLeadsLeft })] : [],
      keepAs: result.mode,
      live: !demo,
      example: demo ? shown.set : undefined,
      // The invented leads were not made for this profile, and not one comes close: say so instead of listing a wall of Low rows.
      nothingFits: demo && !shown.set && !result.ranked.some((r) => r.fit !== "low"),
    });
    say(searchSaid(result.ranked.length));
    focusNewHeading();
    router.push("/results");
  }

  const descriptionField = (
    <>
      <label htmlFor="description" className="block font-semibold">
        {UI.descriptionLabel}
      </label>
      <textarea id="description" className="input mt-1 w-full py-2" rows={aiOn ? 5 : 3} maxLength={DESCRIPTION_MAX} aria-describedby="count" value={description} onChange={(e) => setDescription(e.target.value)} />
      <p id="count" className="text-right text-xs text-muted">
        {description.length.toLocaleString("en-US")} / {DESCRIPTION_MAX.toLocaleString("en-US")} {UI.characters}
      </p>
      {description.length >= DESCRIPTION_MAX && (
        <p role="alert" className="font-medium">
          {UI.descriptionFull}
        </p>
      )}
      {/* PF-68: the question first, then the box, then what sending it means (it stood above the question). */}
      {aiOn && <Consent id="send-notice">{UI.sendNotice}</Consent>}
      {/* PF-86: with AI off nothing reads a text of one's own; an example's text is what the page itself put there. */}
      {!aiOn && !EXAMPLES.some((e) => e.description === description) && <p className="text-xs text-muted">{UI.descriptionNoAi}</p>}
    </>
  );

  // PF-106: beside the form (a wide screen) the bar stands in the profile's own column, so that it is never over the form; under
  // the form (a narrow one) it is pinned over the whole page, so that it stays in sight.
  const confirmBar = shown && (
    <div className="card sticky-foot sticky bottom-0 z-10 mt-3 shadow-lg">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
        {ownList && (
          <button type="button" className="btn-primary" onClick={confirmForList}>
            {UI.confirmForList}
          </button>
        )}
        <button ref={confirmButton} type="button" aria-describedby="confirm-note" disabled={busy === "search"} className={ownList ? "btn" : "btn-primary"} onClick={() => void confirm()}>
          {busy === "search" ? UI.confirming : UI.confirm}
        </button>
        {accessCode.trim() && (
          <label className="flex flex-wrap items-center gap-2 font-semibold">
            {UI.ownerSize}
            <select className="input" value={ownerSize} onChange={(e) => setOwnerSize(Number(e.target.value))}>
              {OWNER_SIZES.map((size) => (
                <option key={size} value={size}>
                  {size}
                </option>
              ))}
            </select>
          </label>
        )}
        <Consent id="confirm-note">{UI.confirmNote}</Consent>
      </div>
      <SlowNote busy={busy === "search"} />
      {missing.length > 0 && (
        <p role="alert" className="mt-1 font-medium">
          {UI.missingIntro}: {missing.map((field) => FIELD_NAME[field]).join(", ")}
        </p>
      )}
      {searchProblem && (
        <p role="alert" className="mt-1 font-medium">
          <Linked text={searchProblem.message} />
        </p>
      )}
    </div>
  );

  return (
    <main className="page">
      <div className="grid gap-4 lg:grid-cols-2 lg:items-start">
        <div className="flex min-w-0 flex-col gap-3">
          <form
            className="card flex flex-col"
            onSubmit={(e) => {
              e.preventDefault();
              if (aiOn) void suggest();
            }}
          >
            {ownList ? <p className="notice mb-3 font-medium">{UI.forListLine}</p> : !aiOn && <p className="mb-3 text-muted">{UI.noAiLine}</p>}
            {/* PF-106: one thing first, the rest behind "More"; the order on screen is the order in the page. The example comes first:
                it is what a newcomer can try at once, without a code. */}
            <div>
              <label htmlFor="example" className="block font-semibold">
                {UI.exampleLabel}
              </label>
              <select
                id="example"
                className="input mt-1 w-full"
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
            </div>

            {/* PF-86: on a phone the profile stands under the whole form; this takes the reader to it. Beside the form it is already in sight. */}
            {shown && (
              <a
                href="#proposal-heading"
                className="text-link mt-2 self-start lg:hidden"
                onClick={(e) => {
                  e.preventDefault();
                  const heading = document.getElementById("proposal-heading");
                  heading?.scrollIntoView();
                  heading?.focus({ preventScroll: true });
                }}
              >
                {UI.profileBelow}
              </a>
            )}

            {aiOn && <div className="mt-3">{descriptionField}</div>}

            <div className="mt-3 flex flex-wrap items-center gap-2">
              {aiOn ? (
                <button ref={suggestButton} type="submit" aria-describedby="send-notice" disabled={busy === "suggest"} className={shown ? "btn" : "btn-primary"}>
                  {busy === "suggest" ? UI.suggesting : UI.suggest}
                </button>
              ) : null}
              <button type="button" className={aiOn || shown ? "btn" : "btn-primary"} onClick={fillMyself}>
                {UI.fillMyself}
              </button>
              {!aiOn && !ownList && (
                <Link href="/import" className="btn">
                  {UI.rankOwnList}
                </Link>
              )}
            </div>

            {/* PF-83: your own company and the companies to leave out. They add to the description; nothing here is required. */}
            <details className="mt-3" open={moreOpen ?? hasMore} onToggle={(e) => setMoreOpen(e.currentTarget.open)}>
              <summary className="min-h-10 cursor-pointer content-center font-semibold">{UI.moreSummary}</summary>
              <div className="mt-2 flex flex-col gap-3">
                {!aiOn && <div>{descriptionField}</div>}
                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label htmlFor="company-name" className="block font-semibold">
                      {UI.companyNameLabel}
                    </label>
                    <input id="company-name" className="input mt-1 w-full" type="text" maxLength={100} autoComplete="organization" aria-describedby="company-note" value={company.name} onChange={(e) => setCompany({ ...company, name: e.target.value })} />
                  </div>
                  <div>
                    <label htmlFor="company-website" className="block font-semibold">
                      {UI.companyWebsiteLabel}
                    </label>
                    <input
                      id="company-website"
                      className="input mt-1 w-full"
                      type="text"
                      inputMode="url"
                      maxLength={100}
                      autoComplete="off"
                      aria-describedby="company-note"
                      aria-invalid={!websiteOk}
                      value={company.website}
                      onChange={(e) => setCompany({ ...company, website: e.target.value })}
                    />
                  </div>
                </div>
                <p id="company-note" className="-mt-2 text-xs text-muted">
                  {UI.companyNote}
                  {aiOn && ` ${UI.companySiteNote}`}
                </p>
                <div>
                  <label htmlFor="leave-out" className="block font-semibold">
                    {UI.leaveOutLabel}
                  </label>
                  <p id="leave-out-note" className="text-xs text-muted">
                    {UI.leaveOutNote}
                  </p>
                  <textarea id="leave-out" className="input mt-1 w-full py-2" rows={3} aria-describedby="leave-out-note" value={company.leaveOut} onChange={(e) => setCompany({ ...company, leaveOut: e.target.value })} />
                  {(dropped.over > 0 || dropped.wrongLength > 0) && (
                    <p role="alert" className="font-medium">
                      {[dropped.over > 0 && fill(UI.leaveOutOver, { max: MAX_LEAVE_OUT, n: dropped.over }), dropped.wrongLength > 0 && fill(UI.leaveOutWrongLength, { n: dropped.wrongLength })].filter(Boolean).join(" ")}
                    </p>
                  )}
                </div>
                <IndustryPicker label={UI.knownIndustries} name={UI.knownIndustries} hint={aiOn ? UI.knownIndustriesNote : UI.knownIndustriesNoteNoAi} chosen={picks} onChange={choosePicks} show={industryName} max={MAX_INDUSTRIES} labelIsHeading />
              </div>
            </details>
          </form>

          <SlowNote busy={busy === "suggest"} />

          {problem && (
            <div className="notice">
              <p role="alert" className="font-medium">
                <Linked text={problem.message} />
              </p>
              {OFFERS_EXAMPLES.includes(problem.kind) && (
                <ul aria-label={UI.examplesOffered} className="mt-2 flex flex-wrap gap-2">
                  {EXAMPLES.map((example) => (
                    <li key={example.id}>
                      <button type="button" className="btn" onClick={() => chooseExample(example)}>
                        {example.name}
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}

          <OwnerAccess />
        </div>

        <div className="min-w-0">
          <p role="status" className="sr-only">
            {!shown ? "" : shown.source === "own" ? UI.ownReady : UI.proposalReady}
          </p>

          {shown ? (
            <section aria-labelledby="proposal-heading">
              <h2 id="proposal-heading" tabIndex={-1} className="section-heading scroll-mt-20 outline-none">
                {UI.proposalHeading}
              </h2>
              <p className="text-muted">{{ ai: UI.sourceAi, example: UI.sourceExample, own: UI.sourceOwn }[shown.source]}</p>
              {shown.site && (
                <div data-testid="site-note" className="mt-1 text-muted">
                  <p>{shown.site.state === "read" ? fill(SITE_NOTES.read, { n: shown.site.pages.length }) : SITE_NOTES[shown.site.why]}</p>
                  {shown.site.state === "read" && (
                    <ul className="break-all">
                      {shown.site.pages.map((page) => (
                        <li key={page.url}>{page.url}</li>
                      ))}
                    </ul>
                  )}
                </div>
              )}
              {shown.proposal?.notes && (
                <p className="mt-1 break-words whitespace-pre-line">
                  <span className="font-medium">{UI.aiNotes}: </span>
                  {shown.proposal.notes}
                </p>
              )}
              <ProfileForm proposal={shown.proposal} industriesPicked={Boolean(shown.picked)} form={shown.form} onChange={change} />
            </section>
          ) : (
            <p className="card text-muted">{aiOn ? UI.profileEmpty : UI.profileEmptyNoAi}</p>
          )}

          {wide && confirmBar}
        </div>
      </div>

      {!wide && confirmBar}
    </main>
  );
}
