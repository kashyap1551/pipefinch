"use client";

import { useRef, useState, useSyncExternalStore } from "react";
import { checkWebhookUrl, forgetWebhook, readWebhook, saveWebhook } from "@/lib/crm/webhook";
import { cleanSignature, MAX_SIGNATURE, readSignature, saveSignature } from "@/lib/email/signature";
import { readTitleLog, saveTitleLog, titleLogFile, TITLE_LOG_FILE } from "@/lib/ranking/titleLog";
import { browserStorage } from "@/lib/workspace/store";
import { Consent } from "../Consent";
import { downloadText } from "../download";
import { fill } from "../fill";
import { ADDRESS_PROBLEM } from "../results/CrmSend";
import { useSession } from "../session";
import { useFocusNext } from "../useFocusNext";
import { forgetTheme, ThemeSwitch } from "../ThemeSwitch";
import { useOwnComputer } from "../useOwnComputer";
import { UI } from "../wording";
import { eraseWorkspace } from "../workspace/useWorkspace";

// Settings, all of them kept in this browser: the address "Send to my CRM" sends to, light or dark, and "Delete everything", which
// asks first.

function subscribe(listener: () => void) {
  window.addEventListener("storage", listener); // another tab changed it
  return () => window.removeEventListener("storage", listener);
}

const savedAddress = () => readWebhook(browserStorage()) ?? "";
const savedName = () => readSignature(browserStorage());
const savedTitles = () => String(readTitleLog(browserStorage()).length);

export function SettingsScreen() {
  const { reset } = useSession();
  const saved = useSyncExternalStore(subscribe, savedAddress, () => "");
  const ownComputer = useOwnComputer();
  const titleCount = Number(useSyncExternalStore(subscribe, savedTitles, () => "0"));
  const [titlesNote, setTitlesNote] = useState("");
  const name = useSyncExternalStore(subscribe, savedName, () => "");
  // Null: the box shows what is saved.
  const [typedName, setTypedName] = useState<string | null>(null);
  const [nameNote, setNameNote] = useState("");
  // Null: the box shows what is saved.
  const [typed, setTyped] = useState<string | null>(null);
  const [problem, setProblem] = useState("");
  const [note, setNote] = useState("");
  const [erasing, setErasing] = useState(false);
  const [erased, setErased] = useState("");
  // Buttons that go once pressed hand the keyboard to what stays.
  const addressBox = useRef<HTMLInputElement>(null);
  const nameBox = useRef<HTMLInputElement>(null);
  const eraseButton = useRef<HTMLButtonElement>(null);
  const focusNext = useFocusNext();

  function keep() {
    setNote("");
    const checked = checkWebhookUrl(typed ?? saved);
    if (!checked.ok) return setProblem(ADDRESS_PROBLEM[checked.reason]);
    setProblem("");
    if (!saveWebhook(browserStorage(), checked.url)) return setNote(UI.saveFailed);
    setTyped(null);
    setNote(UI.settingsSaved);
  }

  function remove() {
    focusNext(() => addressBox.current);
    forgetWebhook(browserStorage());
    setTyped(null);
    setProblem("");
    setNote(UI.settingsForgotten);
  }

  function keepName(text: string) {
    const kept = saveSignature(browserStorage(), text);
    setTypedName(null);
    setNameNote(!kept ? UI.saveFailed : cleanSignature(text) ? UI.signSaved : UI.signForgotten);
  }

  function erase() {
    focusNext(() => eraseButton.current);
    const done = eraseWorkspace();
    setErasing(false);
    if (done) {
      reset();
      forgetTheme();
      setTyped(null);
      setProblem("");
      setNote("");
      setTypedName(null);
      setNameNote("");
    }
    setErased(done ? UI.erased : UI.eraseFailed);
  }

  return (
    <div className="flex flex-col gap-3">
      <section aria-labelledby="crm-heading" className="card">
        <h2 id="crm-heading" className="card-heading">
          {UI.settingsCrmHeading}
        </h2>
        <form
          noValidate
          className="mt-2"
          onSubmit={(e) => {
            e.preventDefault();
            keep();
          }}
        >
          <label htmlFor="webhook" className="block">
            {UI.crmAddressLabel}
          </label>
          <input
            ref={addressBox}
            id="webhook"
            type="url"
            inputMode="url"
            autoComplete="off"
            spellCheck={false}
            aria-describedby="webhook-note"
            className="input mt-1 w-full"
            value={typed ?? saved}
            onChange={(e) => {
              setTyped(e.target.value);
              setNote("");
              setProblem("");
            }}
          />
          <p id="webhook-note" className="mt-1 text-muted">
            {UI.crmAddressNote}
            {ownComputer && ` ${UI.crmLocalNote}`}
          </p>
          {problem && (
            <p role="alert" className="mt-1 font-medium">
              {problem}
            </p>
          )}
          <div className="mt-2 flex flex-wrap gap-2">
            <button type="submit" className="btn-primary">
              {UI.settingsSave}
            </button>
            {saved && (
              <button type="button" className="btn" onClick={remove}>
                {UI.settingsForget}
              </button>
            )}
          </div>
          <Consent>{UI.settingsCrmNote}</Consent>
          <p role="status" className="font-medium">
            {note}
          </p>
        </form>
      </section>

      <section aria-labelledby="sign-heading" className="card">
        <h2 id="sign-heading" className="card-heading">
          {UI.signHeading}
        </h2>
        <form
          noValidate
          className="mt-2"
          onSubmit={(e) => {
            e.preventDefault();
            keepName(typedName ?? name);
          }}
        >
          <label htmlFor="sign-name" className="block">
            {UI.signLabel}
          </label>
          <input
            ref={nameBox}
            id="sign-name"
            type="text"
            autoComplete="off"
            maxLength={MAX_SIGNATURE}
            aria-describedby="sign-note"
            className="input mt-1 w-full"
            value={typedName ?? name}
            onChange={(e) => {
              setTypedName(e.target.value);
              setNameNote("");
            }}
          />
          <p id="sign-note" className="mt-1 text-muted">
            {UI.signNote}
          </p>
          <div className="mt-2 flex flex-wrap gap-2">
            <button type="submit" className="btn">
              {UI.signSave}
            </button>
            {name && (
              <button
                type="button"
                className="btn"
                onClick={() => {
                  focusNext(() => nameBox.current);
                  keepName("");
                }}
              >
                {UI.signForget}
              </button>
            )}
          </div>
          <p role="status" className="font-medium">
            {nameNote}
          </p>
        </form>
      </section>

      <section aria-labelledby="titles-heading" className="card">
        <h2 id="titles-heading" className="card-heading">
          {UI.titlesHeading}
        </h2>
        <p className="mt-1 text-muted">{UI.titlesNote}</p>
        <p className="mt-2" data-testid="titles-count">
          {titleCount ? fill(UI.titlesCount, { n: titleCount }) : UI.titlesNone}
        </p>
        {titleCount > 0 && (
          <div className="mt-2 flex flex-wrap gap-2">
            <button type="button" className="btn" onClick={() => downloadText(titleLogFile(readTitleLog(browserStorage())), TITLE_LOG_FILE)}>
              {UI.titlesDownload}
            </button>
            <button
              type="button"
              className="btn"
              onClick={() => {
                saveTitleLog(browserStorage(), []);
                setTitlesNote(UI.titlesCleared);
              }}
            >
              {UI.titlesClear}
            </button>
          </div>
        )}
        <p role="status" className="mt-1 font-medium">
          {titlesNote}
        </p>
      </section>

      <section aria-labelledby="appearance-heading" className="card">
        <h2 id="appearance-heading" className="card-heading">
          {UI.appearance}
        </h2>
        <p aria-hidden="true" className="mt-2">
          {UI.themeLabel}
        </p>
        <div className="mt-1">
          <ThemeSwitch />
        </div>
      </section>

      <section aria-labelledby="data-heading" className="card">
        <h2 id="data-heading" className="card-heading">
          {UI.yourData}
        </h2>
        <p className="mt-1 text-muted">{UI.workspaceNote}</p>
        <div className="mt-2">
          {!erasing ? (
            <button
              ref={eraseButton}
              type="button"
              className="btn"
              onClick={() => {
                setErased("");
                setErasing(true);
              }}
            >
              {UI.eraseEverything}
            </button>
          ) : (
            <div role="group" aria-label={UI.eraseEverything} className="notice">
              <p className="font-medium">{UI.eraseAsk}</p>
              <div className="mt-2 flex flex-wrap gap-2">
                <button type="button" className="btn-primary" onClick={erase}>
                  {UI.eraseYes}
                </button>
                <button
                  type="button"
                  className="btn"
                  autoFocus
                  onClick={() => {
                    focusNext(() => eraseButton.current);
                    setErasing(false);
                  }}
                >
                  {UI.cancel}
                </button>
              </div>
            </div>
          )}
          <p role="status" className="mt-1 font-medium">
            {erased}
          </p>
        </div>
      </section>
    </div>
  );
}
