import { describe, expect, it } from "vitest";
import { UI } from "@/app/wording";
import { IMPORT_MESSAGES } from "@/lib/csv/messages";
import { DRAFT_MESSAGES, DRAFT_NEXT } from "@/lib/email/draftMessages";
import { PROFILE_MESSAGES } from "@/lib/icp/messages";
import { PROVIDER_MESSAGES } from "@/lib/providers/messages";
import { RESEARCH_MESSAGES } from "@/lib/research/messages";
import { APP_MESSAGES } from "@/lib/search/messages";

// PF-79: every error state and every empty state says, in a plain sentence, what to do next. This holds that each has a
// sentence that starts with an instruction; whether the instruction is the right one is for a reader (e2e/pf79.e2e.ts pictures
// the states). A new message is added to one of these lists by itself; a new empty state is added to UI_STATES by hand.

/** A sentence that starts with something the reader can do. */
const NEXT_STEP = /(?:^|[.!?] )(?:Add|Allow|Ask|Change|Check|Choose|Clear|Confirm|Describe|Do not|Export|Fix|Go|Look|Open|Paste|Pick|Press|Rank|Read|Remove|Save|Select|Set|Suggest|Try|Type|Use|Wait|You can)\b/;

/** A rejected draft's next step is said by the panel, after the reasons (DRAFT_NEXT). Own keys have no screen: no page sends one. */
const ELSEWHERE = new Set(["draft.rejected", "app.own_keys_off"]);

const UI_STATES = [
  // errors
  "requestFailed",
  "importTooBig",
  "importFailed",
  "importNoLeads",
  "importNeedsProfile",
  "importSkippedNext",
  "crmBadAddress",
  "crmNotHttps",
  "crmHasCredentials",
  "crmFailed",
  "crmRefused",
  "saveFailed",
  "eraseFailed",
  "copyFailed",
  "crashText",
  "draftNoAccess",
  "briefNeedsDescription",
  "briefNoCalls",
  "briefFailed",
  "briefNothingHeld",
  "briefOtherOffer",
  // empty
  "profileEmpty",
  "profileEmptyNoAi",
  "noDemoFit",
  "noListText",
  "noRows",
  "pickerEmpty",
  "pickerFull",
  "boardEmpty",
  "workspaceEmpty",
  "workspaceBlocked",
  "noSavedDrafts",
  "logEmpty",
  "signalsNone",
  "notFoundText",
] as const;

const messages: [string, string][] = [
  ...Object.entries(PROVIDER_MESSAGES.pdl).map(([kind, text]): [string, string] => [`pdl.${kind}`, text]),
  ...Object.entries(PROVIDER_MESSAGES.hunter).map(([kind, text]): [string, string] => [`hunter.${kind}`, text]),
  ...Object.entries(APP_MESSAGES).map(([kind, text]): [string, string] => [`app.${kind}`, text]),
  ...Object.entries(PROFILE_MESSAGES).map(([kind, text]): [string, string] => [`profile.${kind}`, text]),
  ...Object.entries(DRAFT_MESSAGES).map(([kind, text]): [string, string] => [`draft.${kind}`, text]),
  ...Object.entries(DRAFT_NEXT).map(([kind, text]): [string, string] => [`draftNext.${kind}`, text]),
  ...Object.entries(RESEARCH_MESSAGES).map(([kind, text]): [string, string] => [`research.${kind}`, text]),
  // A skipped row's reason stands in a table; the sentence above the table says what to do (UI.importSkippedNext).
  ...(["empty_file", "no_name_column", "no_company_column"] as const).map((kind): [string, string] => [`import.${kind}`, IMPORT_MESSAGES[kind]]),
  ...UI_STATES.map((key): [string, string] => [`ui.${key}`, UI[key]]),
];

describe("what to do next", () => {
  it.each(messages.filter(([name]) => !ELSEWHERE.has(name)))("%s says it", (_, text) => {
    expect(text).toMatch(NEXT_STEP);
  });

  it("sends nobody to a setting for a key: Settings holds none", () => {
    expect(messages.filter(([, text]) => /key in your settings/i.test(text))).toEqual([]);
  });
});
