"use client";

import { useState } from "react";
import { checkWebhookUrl, readWebhook, saveWebhook, sendToWebhook, type AddressProblem, type CrmPayload } from "@/lib/crm/webhook";
import { browserStorage } from "@/lib/workspace/store";
import { button, control, mainButton } from "../profile/ChipField";
import { UI } from "../wording";

// "Send to my CRM": the user's own webhook address (asked for once, kept in this browser), then a question that says how many
// leads would go and to which host. Nothing is sent before "Yes, send". No key and no access code ever reaches this.

const PROBLEM: Record<AddressProblem, string> = { invalid: UI.crmBadAddress, not_https: UI.crmNotHttps, credentials: UI.crmHasCredentials };

const fill = (sentence: string, values: Record<string, string | number>) => Object.entries(values).reduce((text, [name, value]) => text.replaceAll(`{${name}}`, String(value)), sentence);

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

  function ask(address: string) {
    const checked = checkWebhookUrl(address);
    setStep(checked.ok ? { name: "confirm", url: checked.url, host: checked.host } : { name: "address", text: address, problem: PROBLEM[checked.reason] });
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
    setStep({ name: "closed" });
    if (result.ok) {
      onSent(leads.leads.length);
      setMessage(fill(UI.crmSent, { host, count: leads.leads.length }));
    } else {
      setMessage(result.status === null ? fill(UI.crmFailed, { host }) : fill(UI.crmRefused, { host, status: result.status }));
    }
  }

  const count = step.name === "confirm" ? payload().leads : [];

  return (
    <div className="mt-3">
      <button type="button" className={button} disabled={disabled || sending} aria-expanded={step.name !== "closed"} onClick={start}>
        {UI.crmSend}
      </button>

      {step.name === "address" && (
        <form
          className="note mt-2"
          noValidate
          onSubmit={(e) => {
            e.preventDefault();
            keep(step.text);
          }}
        >
          <label htmlFor="crm-address" className="block text-sm font-semibold">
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
            className={`${control} mt-1 w-full`}
            value={step.text}
            onChange={(e) => setStep({ name: "address", text: e.target.value })}
          />
          <p id="crm-address-note" className="mt-1 text-sm">
            {UI.crmAddressNote}
          </p>
          {step.problem && (
            <p role="alert" className="mt-1 text-sm font-medium">
              {step.problem}
            </p>
          )}
          <div className="mt-2 flex flex-wrap gap-2">
            <button type="submit" className={mainButton}>
              {UI.crmContinue}
            </button>
            <button type="button" className={button} onClick={() => setStep({ name: "closed" })}>
              {UI.cancel}
            </button>
          </div>
        </form>
      )}

      {step.name === "confirm" && (
        <div role="group" aria-label={UI.crmSend} className="notice mt-2 text-sm">
          <p className="font-medium break-words">{fill(UI.crmAsk, { host: step.host, count: count.length, drafts: count.filter((lead) => lead.draftBody !== null).length })}</p>
          <p className="mt-1">{UI.crmWhat}</p>
          <div className="mt-2 flex flex-wrap gap-2">
            <button type="button" className={mainButton} disabled={sending || disabled} onClick={() => void send(step.url, step.host)}>
              {sending ? UI.crmSending : UI.crmYes}
            </button>
            <button type="button" className={button} disabled={sending} onClick={() => setStep({ name: "address", text: step.url })}>
              {UI.crmChange}
            </button>
            <button type="button" className={button} disabled={sending} onClick={() => setStep({ name: "closed" })}>
              {UI.cancel}
            </button>
          </div>
        </div>
      )}

      <p role="status" className="mt-2 text-sm font-medium break-words">
        {message}
      </p>
    </div>
  );
}
