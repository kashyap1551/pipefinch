import { describe, expect, it } from "vitest";
import { DEMO_ICP } from "@/lib/demo/icp";
import { DEMO_LEADS } from "@/lib/demo/leads";
import { templateDraft } from "@/lib/email/template";
import type { Icp } from "@/lib/icp/types";
import { rankLeads } from "@/lib/ranking/rank";
import {
  deleteEverything,
  deleteProfile,
  emptyWorkspace,
  lastLiveSearch,
  leadKey,
  logExport,
  MAX_AUTO_NAME,
  MAX_DRAFTS,
  MAX_EXPORTS,
  MAX_PROFILES,
  importSlot,
  MAX_SAVED_LEADS,
  parseWorkspace,
  profileIdOf,
  readWorkspace,
  renameProfile,
  saveDraft,
  saveRanking,
  WORKSPACE_KEY,
  writeWorkspace,
  type KeyStore,
  type Workspace,
} from "@/lib/workspace/store";

// The workspace in the browser's storage. Every person here is invented.

function memory(start: Record<string, string> = {}) {
  const kept = new Map(Object.entries(start));
  const store: KeyStore = {
    getItem: (key) => kept.get(key) ?? null,
    setItem: (key, value) => void kept.set(key, value),
    removeItem: (key) => void kept.delete(key),
    key: (index) => [...kept.keys()][index] ?? null,
    get length() {
      return kept.size;
    },
  };
  return { store, kept };
}

const blocked: KeyStore = {
  getItem: () => {
    throw new Error("blocked");
  },
  setItem: () => {
    throw new Error("blocked");
  },
  removeItem: () => {
    throw new Error("blocked");
  },
  key: () => {
    throw new Error("blocked");
  },
  get length(): number {
    throw new Error("blocked");
  },
};

const now = new Date("2026-12-04T05:00:00Z");
const later = new Date("2026-12-04T06:00:00Z");
const ranking = rankLeads(DEMO_LEADS, DEMO_ICP);
const input = { icp: DEMO_ICP, description: "We sell an invented till app to invented cafés.", source: "demo" as const, ...ranking };
const id = profileIdOf(input.icp, input.description);
const withList = () => saveRanking(emptyWorkspace(), input, now);

describe("saving a ranked list", () => {
  it("keeps the profile, the leads with their reasons and fit, and comes back as it went in", () => {
    const { store } = memory();
    expect(writeWorkspace(store, withList())).toBe(true);
    const back = readWorkspace(store);
    expect(back.profiles).toHaveLength(1);
    expect(back.profiles[0]).toMatchObject({ id, description: input.description, icp: DEMO_ICP, savedAt: now.toISOString() });
    expect(back.profiles[0].name.length).toBeGreaterThan(0);
    const list = back.lists[id];
    expect(list.source).toBe("demo");
    expect(list.total).toBe(ranking.ranked.length);
    expect(list.ranked).toEqual(ranking.ranked);
    expect(list.excluded).toEqual(ranking.excluded);
  });

  it("holds one entry for one profile and description, and keeps a name given to it", () => {
    const renamed = renameProfile(withList(), id, "  Cafés first  ");
    const again = saveRanking(renamed, { ...input, ranked: ranking.ranked.slice(0, 3) }, later);
    expect(again.profiles).toHaveLength(1);
    expect(again.profiles[0].name).toBe("Cafés first");
    expect(again.lists[id].ranked).toHaveLength(3);
  });

  it("changes nothing when the same list is saved again", () => {
    const first = withList();
    expect(saveRanking(first, input, later)).toBe(first);
  });

  it("gives another description its own entry, the newest first", () => {
    const two = saveRanking(withList(), { ...input, description: "Another invented business." }, later);
    expect(two.profiles.map((p) => p.description)).toEqual(["Another invented business.", input.description]);
  });

  it(`keeps at most ${MAX_PROFILES} profiles and drops the oldest with its list and drafts`, () => {
    let ws = withList();
    const lead = ranking.ranked[0].lead;
    ws = saveDraft(ws, { profileId: id, lead, language: "en", source: "template", draft: templateDraft(lead, "en") }, now);
    for (let n = 0; n < MAX_PROFILES; n++) ws = saveRanking(ws, { ...input, description: `Invented business number ${n}.` }, later);
    expect(ws.profiles).toHaveLength(MAX_PROFILES);
    expect(ws.profiles.map((p) => p.id)).not.toContain(id);
    expect(Object.keys(ws.lists)).toHaveLength(MAX_PROFILES);
    expect(ws.lists[id]).toBeUndefined();
    expect(ws.drafts).toEqual([]);
  });

  it(`saves the first ${MAX_SAVED_LEADS} leads of a longer list and remembers how many there were`, () => {
    const long = Array.from({ length: MAX_SAVED_LEADS + 5 }, () => ranking.ranked[0]);
    const ws = saveRanking(emptyWorkspace(), { ...input, ranked: long, excluded: [] }, now);
    expect(ws.lists[id].ranked).toHaveLength(MAX_SAVED_LEADS);
    expect(ws.lists[id].total).toBe(MAX_SAVED_LEADS + 5);
  });
});

describe("the automatic name of a saved list", () => {
  const named = (change: Partial<Icp>) => saveRanking(emptyWorkspace(), { ...input, icp: { ...DEMO_ICP, ...change } }, now).profiles[0].name;

  it("is the first industry and the first country, with how many others there are", () => {
    expect(named({ industries: ["restaurants"], hqCountries: ["germany"] })).toBe("Restaurants · Germany");
    expect(named({ industries: ["restaurants", "retail", "hospitality"], hqCountries: ["germany", "austria"] })).toBe("Restaurants +2 · Germany +1");
  });

  it("says that any industry will do", () => {
    expect(named({ industries: [], industriesNote: "any industry", hqCountries: ["germany", "austria"] })).toBe("Any industry · Germany +1");
  });

  it(`is at most ${MAX_AUTO_NAME} characters: a long industry is cut with "…", and the numbers and the country stay`, () => {
    const name = named({ industries: ["transportation/trucking/railroad", "logistics and supply chain"], hqCountries: ["united states"] });
    expect(name).toBe("Transportation, trucking and… +1 · United States");
    expect(name).toHaveLength(48);
    expect(MAX_AUTO_NAME).toBe(48);
  });

  it("is cut at its end when there is no room for the industry either", () => {
    const name = named({ industries: ["transportation/trucking/railroad"], hqCountries: ["south georgia and the south sandwich islands"] });
    expect(name.length).toBeLessThanOrEqual(MAX_AUTO_NAME);
    expect(name).toMatch(/^Transp.*…$/);
  });

  it("is not given again to a list that was saved before", () => {
    const old = renameProfile(withList(), id, "invented old name, longer than the forty-eight of an automatic one");
    expect(saveRanking(old, { ...input, ranked: ranking.ranked.slice(0, 2) }, later).profiles[0].name).toBe("invented old name, longer than the forty-eight of an automatic one");
  });
});

describe("rename and delete", () => {
  it("ignores an empty name and cuts a very long one", () => {
    const ws = withList();
    expect(renameProfile(ws, id, "   ")).toBe(ws);
    expect(renameProfile(ws, id, "x".repeat(200)).profiles[0].name).toHaveLength(80);
  });

  it("deletes a profile with its list and drafts, and nothing else", () => {
    const lead = ranking.ranked[0].lead;
    let ws = saveRanking(withList(), { ...input, description: "Another invented business." }, later);
    const other = ws.profiles[0].id;
    for (const profileId of [id, other]) ws = saveDraft(ws, { profileId, lead, language: "en", source: "template", draft: templateDraft(lead, "en") }, now);
    ws = logExport(ws, { format: "hubspot", count: 2 }, now);
    const after = deleteProfile(ws, id);
    expect(after.profiles.map((p) => p.id)).toEqual([other]);
    expect(Object.keys(after.lists)).toEqual([other]);
    expect(after.drafts.map((d) => d.profileId)).toEqual([other]);
    expect(after.exports).toHaveLength(1);
  });
});

describe("drafts and the download log", () => {
  const lead = ranking.ranked[0].lead;
  const draft = templateDraft(lead, "de");
  const entry = { profileId: id, lead, language: "de" as const, source: "template" as const, draft };

  it("keeps one draft per lead and language, the newest", () => {
    let ws = saveDraft(withList(), entry, now);
    ws = saveDraft(ws, { ...entry, source: "ai", draft: { ...draft, subject: "Neu" } }, later);
    ws = saveDraft(ws, { ...entry, language: "en", draft: templateDraft(lead, "en") }, later);
    expect(ws.drafts).toHaveLength(2);
    expect(ws.drafts.find((d) => d.language === "de")).toMatchObject({ source: "ai", leadKey: leadKey(lead), leadName: lead.person.fullName, companyName: lead.company.name, savedAt: later.toISOString() });
  });

  it("does not let the template shown after a failed AI call replace an AI draft", () => {
    const ws = saveDraft(withList(), { ...entry, source: "ai" }, now);
    expect(saveDraft(ws, { ...entry, afterError: true }, later)).toBe(ws);
    expect(saveDraft(withList(), { ...entry, afterError: true }, later).drafts).toHaveLength(1);
  });

  it("saves no draft for a profile that is not there", () => {
    const ws = emptyWorkspace();
    expect(saveDraft(ws, entry, now)).toBe(ws);
  });

  it(`keeps at most ${MAX_DRAFTS} drafts and ${MAX_EXPORTS} log lines, the newest first`, () => {
    let ws = withList();
    for (let n = 0; n < MAX_DRAFTS + 3; n++) ws = saveDraft(ws, { ...entry, lead: { ...lead, person: { ...lead.person, fullName: `Invented Person ${n}` } } }, now);
    for (let n = 0; n < MAX_EXPORTS + 3; n++) ws = logExport(ws, { format: "pipedrive", count: n + 1 }, now);
    expect(ws.drafts).toHaveLength(MAX_DRAFTS);
    expect(ws.drafts[0].leadName).toBe(`Invented Person ${MAX_DRAFTS + 2}`);
    expect(ws.exports).toHaveLength(MAX_EXPORTS);
    expect(ws.exports[0]).toEqual({ at: now.toISOString(), format: "pipedrive", count: MAX_EXPORTS + 3 });
  });
});

describe("what is never stored", () => {
  it("drops any field it does not know, such as an access code or a key", () => {
    const lead = ranking.ranked[0].lead;
    const secret = "invented-secret-value-000000000000";
    const extra = { accessCode: secret, apiKey: secret, ownKey: secret };
    let ws = saveRanking(emptyWorkspace(), { ...input, ...extra, ranked: ranking.ranked.map((r) => ({ ...r, ...extra })) }, now);
    ws = saveDraft(ws, { profileId: id, lead, language: "en", source: "template", draft: { ...templateDraft(lead, "en"), ...extra }, ...extra }, now);
    ws = logExport(ws, { format: "hubspot", count: 1, ...extra }, now);
    const { store, kept } = memory();
    writeWorkspace(store, { ...ws, ...extra } as Workspace);
    expect([...kept.keys()]).toEqual([WORKSPACE_KEY]);
    expect(kept.get(WORKSPACE_KEY)).not.toContain(secret);
    expect(readWorkspace(store).lists[id].ranked).toHaveLength(ranking.ranked.length);
  });
});

describe("storage that fails or holds something else", () => {
  it("reads an empty workspace and reports a failed save instead of throwing", () => {
    for (const storage of [null, blocked]) {
      expect(readWorkspace(storage)).toEqual(emptyWorkspace());
      expect(writeWorkspace(storage, withList())).toBe(false);
      expect(deleteEverything(storage)).toBe(false);
    }
  });

  it("reads nonsense as empty", () => {
    for (const raw of [null, "", "not json", "7", "null", '{"version":2}', '{"version":1,"profiles":"no"}']) expect(parseWorkspace(raw)).toEqual(emptyWorkspace());
  });

  it("keeps the good entries when one is damaged", () => {
    const good = saveRanking(withList(), { ...input, description: "Another invented business." }, later);
    const damaged = JSON.parse(JSON.stringify(good));
    damaged.profiles[1].icp.hqCountries = [];
    damaged.exports = [{ at: now.toISOString(), format: "hubspot", count: 1 }, { at: 5 }];
    const read = parseWorkspace(JSON.stringify(damaged));
    expect(read.profiles).toHaveLength(1);
    expect(Object.keys(read.lists)).toEqual([read.profiles[0].id]);
    expect(read.exports).toHaveLength(1);
  });
});

describe("delete everything", () => {
  it("clears Pipefinch's own keys and leaves every other one", () => {
    const { store, kept } = memory({ other: "stays", "pipefinchx": "stays", "pipefinch.theme": "dark", "pipefinch.something": "1" });
    writeWorkspace(store, withList());
    expect(deleteEverything(store)).toBe(true);
    expect([...kept.keys()].sort()).toEqual(["other", "pipefinchx"]);
  });
});

describe("the last real search kept in the browser (PF-41)", () => {
  const live = (description: string, at: Date, ranked = ranking.ranked) => (workspace: Workspace) => saveRanking(workspace, { ...input, description, source: "live", ranked }, at);

  it("is nothing for an empty workspace, and nothing for a demo list", () => {
    expect(lastLiveSearch(emptyWorkspace())).toBeNull();
    expect(lastLiveSearch(withList())).toBeNull();
  });

  it("is the newest list that came from a live search, with its profile; demo lists never take its place", () => {
    const two = live("Second invented business.", later)(live("First invented business.", now)(emptyWorkspace()));
    const withDemoAfter = saveRanking(two, { ...input, description: "A demo list, newest of all.", source: "demo" }, new Date("2026-12-04T07:00:00Z"));
    const found = lastLiveSearch(withDemoAfter)!;
    expect(found.profile.description).toBe("Second invented business.");
    expect(found.list.source).toBe("live");
    expect(found.list.savedAt).toBe(later.toISOString());
  });

  it("is not an imported file's list", () => {
    const imported = saveRanking(emptyWorkspace(), { ...input, source: "import", slot: importSlot(input.icp, input.description, "customers.csv") }, now);
    expect(lastLiveSearch(imported)).toBeNull();
  });

  it("is still there after the workspace was written to the storage and read back, as after a reload", () => {
    const { store } = memory();
    writeWorkspace(store, live("A real search, kept.", now, ranking.ranked.slice(0, 5))(emptyWorkspace()));
    const found = lastLiveSearch(readWorkspace(store))!;
    expect(found.list.total).toBe(5);
    expect(found.list.ranked).toHaveLength(5);
  });
});
