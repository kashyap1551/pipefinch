"use client";

import { useEffect, useId, useRef, useState } from "react";
import { hasDemoResearch } from "@/lib/demo/research";
import type { Lead } from "@/lib/leads/types";
import type { Criterion, Reason } from "@/lib/ranking/rank";
import { companyHost } from "@/lib/research/address";
import type { Brief, Fact } from "@/lib/research/brief";
import { noteFor, RESEARCH_NOTE_MAX, saveNote } from "@/lib/research/notes";
import { fitScore, type ScorePoint } from "@/lib/research/score";
import type { ReasonType } from "@/lib/research/signals";
import type { PageKind } from "@/lib/research/site";
import type { Research } from "@/lib/research/types";
import { browserStorage } from "@/lib/workspace/store";
import { Consent } from "../Consent";
import { fill } from "../fill";
import { useShowResult } from "../useFocusNext";
import { UI } from "../wording";
import { Linked } from "../Linked";
import { SlowNote } from "../SlowNote";

// In the panel of one lead: what the company's own website says. A fit score our code adds up, reasons to call with the
// company's own words, and a call prep brief. Nothing is sent to the lead.

export type ResearchState = { busy: boolean; research?: Research; message?: string; /** The saved example of an invented company. */ demo?: boolean };

const CRITERION: Record<Criterion, string> = { industry: UI.criterionIndustry, size: UI.criterionSize, hqCountry: UI.criterionHqCountry, role: UI.criterionRole, level: UI.criterionLevel };
const OUTCOME = { met: UI.researchMet, "not met": UI.researchNotMet, "no evidence": UI.researchNoEvidence, "any level": UI.researchAnyLevel } as const;
const SIGNAL: Record<ReasonType, string> = {
  hiring_sales: UI.signalHiringSales,
  hiring: UI.signalHiring,
  new_product: UI.signalNewProduct,
  expansion: UI.signalExpansion,
  funding: UI.signalFunding,
  new_leader: UI.signalNewLeader,
  partnership: UI.signalPartnership,
};
const SOURCE: Record<PageKind, string> = { home: UI.sourceHome, about: UI.sourceAbout, product: UI.sourceProduct, careers: UI.sourceCareers, news: UI.sourceNews };
const NO_BRIEF: Record<NonNullable<Research["noBrief"]>, string> = {
  needs_description: UI.briefNeedsDescription,
  daily_cap: UI.briefNoCalls,
  failed: UI.briefFailed,
  nothing_held: UI.briefNothingHeld,
  other_offer: UI.briefOtherOffer,
};

const pointLine = (p: ScorePoint): string =>
  p.from === "profile"
    ? fill(UI.researchScoreProfile, { points: p.points, max: p.max, point: CRITERION[p.criterion], outcome: OUTCOME[p.outcome] })
    : fill(UI.researchScoreSignal, { points: p.points, reason: SIGNAL[p.type] });

const LANGUAGE_NAMES = new Intl.DisplayNames(["en"], { type: "language" });

/** The words of the company, their language when it is not English, and the page they are on. An invented page has no address to open. */
function Quote({ quote, url, kind, lang, demo }: { quote: string; url: string; kind: PageKind; lang?: string; demo?: boolean }) {
  return (
    <>
      <blockquote lang={lang} className="mt-1 border-l-2 border-line pl-2 break-words text-muted">“{quote}”</blockquote>
      {lang && <p className="text-xs text-muted">{fill(UI.researchQuoteLanguage, { language: LANGUAGE_NAMES.of(lang) ?? lang })}</p>}
      {demo ? (
        <p className="text-xs text-muted">{SOURCE[kind]}</p>
      ) : (
        <a href={url} target="_blank" rel="noopener noreferrer" className="text-link inline-flex min-h-10 items-center text-xs">
          {SOURCE[kind]}
        </a>
      )}
    </>
  );
}

function Facts({ facts, demo }: { facts: Fact[]; demo?: boolean }) {
  return (
    <ul className="mt-1 flex flex-col gap-1">
      {facts.map((fact) => (
        <li key={fact.text}>
          <p className="break-words">{fact.text}</p>
          <details onToggle={(e) => e.currentTarget.open && e.currentTarget.scrollIntoView({ block: "nearest" })}>
            <summary className="min-h-10 cursor-pointer content-center text-xs font-medium">{UI.briefSource}</summary>
            <Quote {...fact} demo={demo} />
          </details>
        </li>
      ))}
    </ul>
  );
}

function BriefView({ brief, demo }: { brief: Brief; demo?: boolean }) {
  const heading = "mt-2 font-medium";
  return (
    <section>
      <h4 className="card-heading">{UI.briefHeading}</h4>
      {brief.whatTheyDo.length > 0 && (
        <>
          <h5 className={heading}>{UI.briefWhat}</h5>
          <Facts facts={brief.whatTheyDo} demo={demo} />
        </>
      )}
      {brief.pains.length > 0 && (
        <>
          <h5 className={heading}>{UI.briefPains}</h5>
          <p className="text-xs text-muted">{UI.briefPainsNote}</p>
          <Facts facts={brief.pains} demo={demo} />
        </>
      )}
      {brief.questions.length > 0 && (
        <>
          <h5 className={heading}>{UI.briefQuestions}</h5>
          <ol className="mt-1 flex list-decimal flex-col gap-1 pl-5">
            {brief.questions.map((question) => (
              <li key={question} className="break-words">
                {question}
              </li>
            ))}
          </ol>
        </>
      )}
      {brief.openers.length > 0 && (
        <>
          <h5 className={heading}>{UI.briefOpeners}</h5>
          <Facts facts={brief.openers} demo={demo} />
        </>
      )}
    </section>
  );
}

/** "This is wrong": a note, saved in this browser. */
function WrongResearch({ leadKey }: { leadKey: string }) {
  const id = useId();
  const [open, setOpen] = useState(false);
  const [note, setNote] = useState(() => noteFor(browserStorage(), leadKey)?.note ?? "");
  const [said, setSaid] = useState("");
  const form = useRef<HTMLDivElement>(null);
  const box = useRef<HTMLTextAreaElement>(null);
  // The form opens under its link, often below the fold: bring it into view, with the keyboard in its box.
  useEffect(() => {
    if (!open) return;
    form.current?.scrollIntoView({ block: "nearest" });
    box.current?.focus({ preventScroll: true });
  }, [open]);

  return (
    <div>
      <button type="button" className="text-link min-h-10 cursor-pointer text-xs underline" aria-expanded={open} aria-controls={open ? id : undefined} onClick={() => setOpen(!open)}>
        {UI.reportResearch}
      </button>
      {open && (
        <div ref={form} id={id} className="mt-1 flex flex-col items-start gap-2 rounded-xl bg-sunken p-3">
          <label className="flex w-full flex-col gap-1">
            <span className="font-medium">{UI.researchWrongNote}</span>
            <textarea
              ref={box}
              className="input w-full py-1"
              rows={3}
              maxLength={RESEARCH_NOTE_MAX}
              value={note}
              onChange={(e) => {
                setNote(e.target.value);
                setSaid("");
              }}
            />
          </label>
          <button type="button" className="btn" disabled={!note.trim()} onClick={() => setSaid(saveNote(browserStorage(), leadKey, note, new Date()) ? UI.researchNoteSaved : UI.saveFailed)}>
            {UI.researchSaveNote}
          </button>
          <p role="status">{said}</p>
        </div>
      )}
    </div>
  );
}

type Props = { lead: Lead; leadKey: string; reasons: Reason[]; state: ResearchState; onResearch: () => void };

export function ResearchPanel({ lead, leadKey, reasons, state, onResearch }: Props) {
  const id = useId();
  const result = useRef<HTMLDivElement>(null);
  const show = useShowResult(state.busy, () => result.current, "start");
  const invented = hasDemoResearch(lead);
  // An invented lead without saved pages, or a lead without a website, has nothing to research.
  if (!invented && (lead.source === "demo" || !companyHost(lead.company.domain))) return null;
  const { research, demo } = state;
  const score = research && fitScore(reasons, research.signals);
  const leftOut = research ? research.droppedSignals + research.droppedSentences : 0;

  return (
    <section aria-labelledby={`${id}-heading`} data-research className="flex flex-col gap-3 border-t border-line pt-3">
      <h3 id={`${id}-heading`} className="card-heading">
        {UI.researchHeading}
      </h3>
      {!research && (
        <div>
          <button
            type="button"
            className="btn"
            aria-describedby={`${id}-notice`}
            disabled={state.busy}
            onClick={(e) => {
              show(e.currentTarget);
              onResearch();
            }}
          >
            {state.busy ? UI.researching : UI.researchButton}
          </button>
          <Consent id={`${id}-notice`}>{invented ? UI.researchDemoNotice : UI.researchNotice}</Consent>
        </div>
      )}
      <div ref={result} tabIndex={-1} data-research-result className="flex scroll-mt-4 flex-col gap-3">
        <SlowNote busy={state.busy} />
        {state.message && (
          <p role="alert" className="font-medium break-words">
            <Linked text={state.message} />
          </p>
        )}
        {research && score && (
          <>
            {demo && <p className="text-muted">{UI.researchSaved}</p>}
            <section>
              <h4 className="card-heading">{fill(UI.researchScore, { score: score.score })}</h4>
              <p className="text-xs text-muted">{UI.researchScoreNote}</p>
              <ul className="mt-1 flex flex-col gap-1 text-xs">
                {score.points.map((point) => (
                  <li key={point.from === "profile" ? point.criterion : point.type}>{pointLine(point)}</li>
                ))}
              </ul>
            </section>
            <section>
              <h4 className="card-heading">{UI.signalsHeading}</h4>
              {research.signals.length === 0 ? (
                <p className="mt-1">{UI.signalsNone}</p>
              ) : (
                <ul className="mt-1 flex flex-col gap-2">
                  {research.signals.map((signal) => (
                    <li key={signal.quote}>
                      <p className="font-medium">{SIGNAL[signal.type]}</p>
                      <Quote {...signal} demo={demo} />
                    </li>
                  ))}
                </ul>
              )}
            </section>
            {research.brief && <BriefView brief={research.brief} demo={demo} />}
            {research.noBrief && <p className="text-muted">{NO_BRIEF[research.noBrief]}</p>}
            {leftOut > 0 && <p className="text-xs text-muted">{fill(UI.researchLeftOut, { count: leftOut })}</p>}
            <WrongResearch leadKey={leadKey} />
          </>
        )}
      </div>
    </section>
  );
}
