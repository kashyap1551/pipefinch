import { describe, expect, it, vi } from "vitest";
import { readSwitches } from "@/lib/config/switches";
import { ALL_EXAMPLE_LEADS } from "@/lib/demo/exampleLeads";
import { loadLeads } from "@/lib/leads/source";
import { exampleLead } from "./helpers";

describe("kill switches", () => {
  it("are off unless set", () => {
    expect(readSwitches({})).toEqual({ dataEnabled: false, aiEnabled: false, ownKeysEnabled: false });
    expect(readSwitches(process.env)).toEqual({ dataEnabled: false, aiEnabled: false, ownKeysEnabled: false });
  });

  it("switch on only for the exact word true", () => {
    expect(readSwitches({ DATA_ENABLED: "true", AI_ENABLED: "true" })).toEqual({ dataEnabled: true, aiEnabled: true, ownKeysEnabled: false });
    for (const value of ["TRUE", "1", "yes", " true", "false", ""]) {
      expect(readSwitches({ DATA_ENABLED: value, AI_ENABLED: value }), value).toEqual({ dataEnabled: false, aiEnabled: false, ownKeysEnabled: false });
    }
  });
});

describe("where leads come from", () => {
  it("is demo data when DATA_ENABLED is off, and the live search is never touched", async () => {
    const live = vi.fn(async () => [exampleLead({ source: "pdl" })]);
    await expect(loadLeads({ dataEnabled: false, aiEnabled: true, ownKeysEnabled: false }, live)).resolves.toEqual({ mode: "demo", leads: ALL_EXAMPLE_LEADS });
    expect(live).not.toHaveBeenCalled();
  });

  it("is the live search only when data is switched on", async () => {
    const found = [exampleLead({ source: "pdl" })];
    await expect(loadLeads({ dataEnabled: true, aiEnabled: false, ownKeysEnabled: false }, async () => found)).resolves.toEqual({ mode: "live", leads: found });
  });

  it("stays demo data when there is no live search yet", async () => {
    await expect(loadLeads({ dataEnabled: true, aiEnabled: false, ownKeysEnabled: false })).resolves.toEqual({ mode: "demo", leads: ALL_EXAMPLE_LEADS });
  });
});
