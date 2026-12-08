import { describe, expect, it } from "vitest";
import { LEVEL_NAMES } from "@/app/wording";
import { emptyForm, formToIcp, type ProfileForm } from "@/lib/icp/form";
import { addPick, BUYER_CHOICES, departmentName, dropdownKey, LEVEL_CHOICES, levelsShown, newBuyer, NO_KEYS, NO_ROLE, offer, RETIRED_LEVELS, toggle, type BuyerChoice, type Keys } from "@/lib/icp/pickers";
import { MAX_BUYERS, type Buyer } from "@/lib/icp/types";
import { JOB_LEVELS, JOB_ROLES, SIZE_BANDS, type JobLevel } from "@/lib/leads/vocab";

// The profile form's pickers (PF-49): one choice is one action, and the profile sent is the one the old controls made.

describe("choosing adds at once", () => {
  it("adds the picked value at the end", () => {
    expect(addPick(SIZE_BANDS, ["11-50"], "1-10")).toEqual(["11-50", "1-10"]);
  });

  it("adds nothing for the placeholder, for a value that is not offered, or for one already chosen", () => {
    expect(addPick(SIZE_BANDS, ["11-50"], "")).toBeNull();
    expect(addPick(SIZE_BANDS, ["11-50"], "7-9")).toBeNull();
    expect(addPick(SIZE_BANDS, ["11-50"], "11-50")).toBeNull();
  });

  it("offers only what is not chosen yet", () => {
    expect(offer(SIZE_BANDS, ["1-10", "51-200"])).toEqual({ options: SIZE_BANDS.filter((band) => band !== "1-10" && band !== "51-200"), full: false });
  });

  it("offers nothing at the limit, and adds nothing", () => {
    const three: BuyerChoice[] = ["sales", "finance", "legal"];
    expect(offer(BUYER_CHOICES, three, MAX_BUYERS)).toEqual({ options: [], full: true });
    expect(addPick(BUYER_CHOICES, three, "operations", MAX_BUYERS)).toBeNull();
  });

  it("says full when everything is chosen", () => {
    expect(offer(SIZE_BANDS, SIZE_BANDS)).toEqual({ options: [], full: true });
  });
});

describe("a dropdown by keyboard: moving adds nothing, Enter adds", () => {
  const choices = [
    { value: "united arab emirates", label: "United Arab Emirates" },
    { value: "united kingdom", label: "United Kingdom" },
    { value: "united states", label: "United States" },
    { value: "uruguay", label: "Uruguay" },
  ];
  /** Presses the keys one after another, 100 ms apart, and keeps what was added. */
  function press(...keys: string[]) {
    let state: Keys = NO_KEYS;
    const added: string[] = [];
    const handled: boolean[] = [];
    keys.forEach((key, i) => {
      const step = dropdownKey(state, key, choices, 1000 + i * 100);
      state = step.state;
      handled.push(step.handled);
      if (step.add !== null) added.push(step.add);
    });
    return { state, added, handled };
  }

  it("moves with the arrows, and stops at both ends", () => {
    expect(press("ArrowDown").state.pending).toBe("united arab emirates");
    expect(press("ArrowDown", "ArrowDown").state.pending).toBe("united kingdom");
    expect(press("ArrowDown", "ArrowDown", "ArrowUp", "ArrowUp", "ArrowUp").state.pending).toBe("united arab emirates");
    expect(press("End", "ArrowDown").state.pending).toBe("uruguay");
    expect(press("End", "Home").state.pending).toBe("united arab emirates");
    expect(press("ArrowRight", "ArrowRight", "ArrowLeft").state.pending).toBe("united arab emirates");
    const moved = press("ArrowDown", "ArrowDown", "PageDown", "PageUp");
    expect(moved.added).toEqual([]);
    // The browser must not act on these keys itself: on some systems it would change the dropdown's value, and that adds.
    expect(moved.handled).toEqual([true, true, true, true]);
  });

  it("adds the highlighted one with Enter or the space bar, and starts again from the placeholder", () => {
    for (const choose of ["Enter", " "]) {
      const run = press("ArrowDown", "ArrowDown", choose);
      expect(run.added).toEqual(["united kingdom"]);
      expect(run.state.pending).toBeNull();
    }
  });

  it("finds by typing, without adding", () => {
    expect(press("u", "r").state.pending).toBe("uruguay");
    expect(press(..."united s").state.pending).toBe("united states");
    expect(press(..."united s").added).toEqual([]);
    // The same letter again goes to the next name that starts with it.
    expect(press("u", "u").state.pending).toBe("united kingdom");
    // After a pause the typing starts anew.
    const late = dropdownKey(press("u", "n").state, "u", choices, 60_000);
    expect(late.state.pending).toBe("united kingdom");
  });

  it("leaves the browser's own keys alone", () => {
    for (const key of ["Enter", " ", "Tab", "Escape", "F4", "Shift"]) {
      expect(press(key).handled, key).toEqual([false]);
      expect(press(key).added, key).toEqual([]);
    }
  });

  it("forgets the highlight with Escape", () => {
    const run = press("ArrowDown", "Escape", "Enter");
    expect(run.added).toEqual([]);
    expect(run.state.pending).toBeNull();
  });
});

describe("the buyers", () => {
  // PF-50: two levels are no longer offered (the owner's decision), so the offered and the retired ones together are the list.
  it("offers eight levels, each once, with a name written for people", () => {
    expect(LEVEL_CHOICES).toHaveLength(8);
    expect(RETIRED_LEVELS).toEqual(["training", "unpaid"]);
    expect([...LEVEL_CHOICES, ...RETIRED_LEVELS].sort()).toEqual([...JOB_LEVELS].sort());
    expect(LEVEL_CHOICES.slice(0, 5).map((level) => LEVEL_NAMES[level])).toEqual(["Owner", "C-level", "VP", "Director", "Manager"]);
    for (const level of JOB_LEVELS) expect(LEVEL_NAMES[level], level).not.toBe(level);
  });

  it("still shows a retired level that a buyer holds, so that it can be turned off", () => {
    expect(levelsShown([])).toEqual(LEVEL_CHOICES);
    expect(levelsShown(["director", "training"])).toEqual([...LEVEL_CHOICES, "training"]);
    expect(levelsShown(["unpaid", "training"])).toEqual([...LEVEL_CHOICES, "training", "unpaid"]);
    expect(toggle<JobLevel>(["director", "training"], "training")).toEqual(["director"]);
  });

  it("sends a retired level a profile holds, unchanged", () => {
    const form: ProfileForm = { ...emptyForm(), anyIndustry: true, sizeBands: ["11-50"], hqCountries: ["germany"], buyers: [{ role: "operations", levels: ["training", "unpaid"] }] };
    const read = formToIcp(form);
    expect(read.ok && read.icp.buyers).toEqual([{ role: "operations", levels: ["training", "unpaid"] }]);
  });

  it("offers every department, and the buyer without one", () => {
    expect(BUYER_CHOICES).toEqual([NO_ROLE, ...JOB_ROLES]);
    expect(departmentName("operations")).toBe("Operations");
    expect(departmentName("human_resources")).toBe("Human resources");
  });

  it("turns a level on and off", () => {
    expect(toggle<JobLevel>([], "vp")).toEqual(["vp"]);
    expect(toggle<JobLevel>(["vp", "director"], "vp")).toEqual(["director"]);
  });
});

// The old controls as they were at 7570585 (app/profile/ChipField.tsx and ProfileForm.tsx): "Add" put the picked value at the end,
// the "×" filtered it out, and a new buyer had no level, or "owner" when it had no role.
const oldAdd = <T>(chosen: T[], value: T): T[] => [...chosen, value];
const oldRemove = <T>(chosen: T[], value: T): T[] => chosen.filter((v) => v !== value);
const oldBuyer = (choice: BuyerChoice): Buyer => (choice === NO_ROLE ? { role: null, levels: ["owner"] } : { role: choice, levels: [] });

describe("the profile sent to the server is the same as before", () => {
  it("through the old controls and through the new ones", () => {
    const base: ProfileForm = { ...emptyForm(), anyIndustry: true };

    let before = base;
    before = { ...before, sizeBands: oldAdd(oldAdd(before.sizeBands, "501-1000"), "201-500") };
    before = { ...before, hqCountries: oldAdd(before.hqCountries, "united states") };
    let first = oldBuyer("operations");
    let second = oldBuyer(NO_ROLE);
    first = { ...first, levels: oldAdd<JobLevel>(first.levels, "director") };
    first = { ...first, levels: oldAdd<JobLevel>(first.levels, "vp") };
    first = { ...first, levels: oldAdd<JobLevel>(first.levels, "manager") };
    first = { ...first, levels: oldRemove<JobLevel>(first.levels, "director") };
    second = { ...second, levels: oldAdd<JobLevel>(second.levels, "cxo") };
    before = { ...before, buyers: [first, second] };

    let after = base;
    after = { ...after, sizeBands: addPick(SIZE_BANDS, addPick(SIZE_BANDS, after.sizeBands, "501-1000")!, "201-500")! };
    after = { ...after, hqCountries: ["united states"] };
    const one = newBuyer("operations");
    const two = newBuyer(NO_ROLE);
    for (const level of ["director", "vp", "manager", "director"] as const) one.levels = toggle(one.levels, level);
    two.levels = toggle(two.levels, "cxo");
    after = { ...after, buyers: [one, two] };

    const old = formToIcp(before);
    expect(old.ok).toBe(true);
    expect(formToIcp(after)).toEqual(old);
    expect(old.ok && old.icp.buyers).toEqual([
      { role: "operations", levels: ["vp", "manager"] },
      { role: null, levels: ["owner", "cxo"] },
    ]);
  });
});
