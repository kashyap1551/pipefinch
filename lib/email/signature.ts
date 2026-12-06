import { PREFIX, type KeyStore } from "../workspace/store";
import type { Draft, Language } from "./draftTypes";
import { TEMPLATES } from "./template";

// The name a user signs with (PF-36). Kept only in this browser, like the saved lists and the webhook address, under a key that starts
// with "pipefinch." so that "Delete everything" removes it. It is NEVER part of a request to our server: the AI is not given it (rule
// 10 of the instructions: the model never signs), and code adds it to the draft after the answer, in the browser. Safe to load there.

export const SIGNATURE_KEY = `${PREFIX}signature`;
/** The longest sign-off kept. */
export const MAX_SIGNATURE = 60;

/** One line of text: control characters, line breaks and runs of spaces become one space; the ends are trimmed; cut at the longest. */
export const cleanSignature = (text: string): string => text.replace(/[\p{Cc}\p{Zl}\p{Zp}]+/gu, " ").replace(/\s+/g, " ").trim().slice(0, MAX_SIGNATURE).trim();

export function readSignature(storage: KeyStore | null): string {
  try {
    return cleanSignature(storage?.getItem(SIGNATURE_KEY) ?? "");
  } catch {
    return "";
  }
}

/** False when the browser did not keep it. Saving nothing removes it. */
export function saveSignature(storage: KeyStore | null, text: string): boolean {
  const name = cleanSignature(text);
  if (!storage) return false;
  try {
    if (name) storage.setItem(SIGNATURE_KEY, name);
    else storage.removeItem(SIGNATURE_KEY);
    return true;
  } catch {
    return false;
  }
}

/**
 * The draft with the user's name on its own line under the closing phrase. A template holds "[Your name]" / "[Ihr Name]" for it: the
 * name takes that place. With no name saved, the draft stays as it is. Never signs twice.
 */
export function signDraft(draft: Draft, language: Language, signature: string): Draft {
  const name = cleanSignature(signature);
  if (!name) return draft;
  const placeholder = TEMPLATES[language].sign;
  if (draft.body.includes(placeholder)) return { ...draft, body: draft.body.replace(placeholder, name) };
  const body = draft.body.trimEnd();
  return body.split("\n").at(-1)?.trim() === name ? draft : { ...draft, body: `${body}\n${name}` };
}
