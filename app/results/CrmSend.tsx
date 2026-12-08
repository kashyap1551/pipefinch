"use client";

import { useRef, useState } from "react";
import { checkWebhookUrl, readWebhook, saveWebhook, sendToWebhook, type AddressProblem, type CrmPayload } from "@/lib/crm/webhook";
import { browserStorage } from "@/lib/workspace/store";
import { Consent } from "../Consent";
import { fill } from "../fill";
import { useFocusNext } from "../useFocusNext";
import { useOwnComputer } from "../useOwnComputer";
import { UI } from "../wording";

// "Send to my CRM": the user's own webhook address (asked for once, kept in this browser, changeable in Settings), then a question
// that says how many leads would go and to which host. Nothing is sent before "Yes, send". No key and no access code ever reaches
// this.

export const ADDRESS_PROBLEM: Record<AddressProblem, string> = { invalid: UI.crmBadAddress, not_https: UI.crmNotHttps, credentials: UI.crmHasCredentials };

type Step = { name: "closed" } | { name: "address"; text: string; problem?: string } | { name: "confirm"; url: string; host: string };

type Props = {
  /** The picked leads as they would be sent, as they are now. */
  payload: () => CrmPayload;
  disabled: boolean;
  onSent: (count: number) => void;
};

export function CrmSend({ payload, disabled, onSent }: Props) {
  const [step, setStep] = useState<Step>({ name: "closed" });
  const [sending, setSending] = useState(false);
  const [message, setMessage] = useState("");
  // The address as given on this page, for a browser that keeps nothing.
  const [typed, setTyped] = useState<string | null>(null);
  const ownComputer = useOwnComputer();
  // When a step closes and takes its buttons with it, the keyboard goes back to "Send to my CRM".
  const button = useRef<HTMLButtonElement>(null);
  const focusNext = useFocusNext();
  function close() {
    focusNext(() => button.current);
    setStep({ name: "closed" });
  }

  function ask(address: string) {
    const checked = checkWebhookUrl(address);
    setStep(checked.ok ? { name: "confirm", url: checked.url, host: checked.host } : { name: "address", text: address, problem: ADDRESS_PROBLEM[checked.reason] });
  }

  function start() {
    setMessage("");
    const known = readWebhook(browserStorage()) ?? typed;
    if (known) ask(known);
    else setStep({ name: "address", text: "" });
  }

  function keep(address: string) {
    const checked = checkWebhookUrl(address);
    if (checked.ok) {
      setTyped(checked.url);
      saveWebhook(browserStorage(), checked.url);
    }
    ask(address);
  }

  async function send(url: string, host: string) {
    const leads = payload();
    setSending(true);
    setMessage("");
    const result = await sendToWebhook(url, leads);
    setSending(false);
    close();
    if (result.ok) {
      onSent(leads.leads.length);
      setMessage(fill(UI.crmSent, { host, count: leads.leads.length }));
    } else {
      setMessage(result.status === null ? fill(UI.crmFailed, { host }) : fill(UI.crmRefused, { host, status: result.status }));
    }
  }

  const count = step.name === "confirm" ? payload().leads : [];

  return (
    <div className="flex min-w-0 flex-1 basis-72 flex-col">
      <button ref={button} type="button" className="btn self-start" aria-expanded={step.name !== "closed"} aria-describedby="crm-what" disabled={disabled || sending} onClick={start}>
        {UI.crmSend}
      </button>
      <Consent id="crm-what">{UI.crmWhat}</Consent>

      {step.name === "address" && (
        <form
          className="note mt-2"
          noValidate
          onSubmit={(e) => {
            e.preventDefault();
            keep(step.text);
          }}
        >
          <label htmlFor="crm-address" className="block font-semibold">
            {UI.crmAddressLabel}
          </label>
          <input
            id="crm-address"
            type="url"
            inputMode="url"
            autoComplete="off"
            spellCheck={false}
            autoFocus
            aria-describedby="crm-address-note"
            className="input mt-1 w-full"
            value={step.text}
            onChange={(e) => setStep({ name: "address", text: e.target.value })}
          />
          <p id="crm-address-note" className="mt-1 text-muted">
            {UI.crmAddressNote}
            {ownComputer && ` ${UI.crmLocalNote}`}
          </p>
          {step.problem && (
            <p role="alert" className="mt-1 font-medium">
              {step.problem}
            </p>
          )}
          <div className="mt-2 flex flex-wrap gap-2">
            <button type="submit" className="btn-primary">
              {UI.crmContinue}
            </button>
            <button type="button" className="btn" onClick={close}>
              {UI.cancel}
            </button>
          </div>
        </form>
      )}

      {step.name === "confirm" && (
        <div role="group" aria-label={UI.crmSend} className="notice mt-2">
          <p className="font-medium break-words">{fill(UI.crmAsk, { host: step.host, count: count.length, drafts: count.filter((lead) => lead.draftBody !== null).length })}</p>
          <div className="mt-2 flex flex-wrap gap-2">
            <button type="button" className="btn-primary" disabled={sending || disabled} onClick={() => void send(step.url, step.host)}>
              {sending ? UI.crmSending : UI.crmYes}
            </button>
            <button type="button" className="btn" disabled={sending} onClick={() => setStep({ name: "address", text: step.url })}>
              {UI.crmChange}
            </button>
            <button type="button" className="btn" autoFocus disabled={sending} onClick={close}>
              {UI.cancel}
            </button>
          </div>
        </div>
      )}

      <p role="status" className="font-medium break-words">
        {message}
      </p>
    </div>
  );
}
