import { describe, expect, it } from "vitest";
import { exclusionFor } from "@/lib/icp/exclusions";
import { icpSchema } from "@/lib/icp/types";
import { companyKey, domainOf, MAX_LEAVE_OUT, parseLeaveOut, withOwnCompany } from "@/lib/icp/ownCompany";
import { rankLeads } from "@/lib/ranking/rank";
import { emptyWorkspace, profileIdOf, readWorkspace, saveRanking, writeWorkspace, WORKSPACE_KEY, type KeyStore } from "@/lib/workspace/store";
import { exampleIcp, exampleLead } from "./helpers";

// PF-83: a lead of the user's own company, or of a company on their leave-out list, is left out by code. Invented names only.

const at = (name: string, domain: string | null) => exampleLead({ company: { ...exampleLead().company, name, domain } });
const own = (name: string, website = "") => withOwnCompany(exampleIcp(), { name, website });
const hit = (icp: ReturnType<typeof exampleIcp>, lead = exampleLead()) => exclusionFor(lead, icp);

describe("the key of a company name", () => {
  it("ignores capitals, accents, punctuation and spaces", () => {
    expect(companyKey("  KESTREL  Sample-Robotics ")).toBe(companyKey("kestrel sample robotics"));
    expect(companyKey("Café Müller")).toBe(companyKey("cafe muller"));
  });

  it("drops a closing legal word, as many as are stacked, in either spelling", () => {
    for (const name of ["Kestrel GmbH", "Kestrel G.m.b.H.", "Kestrel Inc", "Kestrel, Inc.", "Kestrel Ltd.", "Kestrel LLC", "Kestrel AG", "Kestrel SE", "Kestrel GmbH & Co. KG", "Kestrel Corporation"]) {
      expect(companyKey(name), name).toBe("kestrel");
    }
  });

  it("keeps a word that only looks like one inside the name", () => {
    expect(companyKey("Incline Works")).toBe("incline works");
    expect(companyKey("Agile Co-op")).toBe("agile co op");
  });

  it("is null for a name that is nothing but a legal word or nothing", () => {
    expect(companyKey("GmbH")).toBeNull();
    expect(companyKey("  ")).toBeNull();
  });
});

describe("the domain of a typed website", () => {
  it("takes the host of an address, without www or the path", () => {
    expect(domainOf("https://www.Kestrel.example.com/about?x=1")).toBe("kestrel.example.com");
    expect(domainOf("KESTREL.example.com")).toBe("kestrel.example.com");
  });

  it("is null for something that is not an address", () => {
    expect(domainOf("Kestrel Sample Robotics")).toBeNull();
    expect(domainOf("")).toBeNull();
    expect(domainOf("localhost")).toBeNull();
  });
});

describe("your own company", () => {
  it("matches the same domain, with or without www, in any case", () => {
    const icp = own("", "https://WWW.Kestrel.example.com/");
    expect(hit(icp)).toEqual({ field: "company.domain", matched: "kestrel.example.com", why: "own" });
    expect(hit(icp, at("Other", "www.kestrel.example.com"))).toMatchObject({ why: "own" });
  });

  it("matches a subdomain of your website", () => {
    const icp = own("", "kestrel.example.com");
    expect(hit(icp, at("Other", "shop.kestrel.example.com"))).toMatchObject({ field: "company.domain", why: "own" });
    expect(hit(icp, at("Other", "eu.shop.kestrel.example.com"))).toMatchObject({ why: "own" });
  });

  it("does not match a domain that only ends in the same letters, or one the website is a subdomain of", () => {
    expect(hit(own("", "kestrel.example.com"), at("Other", "notkestrel.example.com"))).toBeNull();
    expect(hit(own("", "kestrel.example.com"), at("Other", "example.com"))).toBeNull();
    expect(hit(own("", "kestrel.example.com"), at("Other", "kestrel.example.com.evil.example.net"))).toBeNull();
  });

  it("matches the name, in any case, and with or without GmbH or Inc", () => {
    expect(hit(own("kestrel sample robotics gmbh"), at("KESTREL SAMPLE ROBOTICS", null))).toEqual({ field: "company.name", matched: "KESTREL SAMPLE ROBOTICS", why: "own" });
    expect(hit(own("Kestrel Sample Robotics"), at("Kestrel Sample Robotics, Inc.", null))).toMatchObject({ why: "own" });
    expect(hit(own("Kestrel Sample Robotics Inc"), at("Kestrel Sample Robotics GmbH", null))).toMatchObject({ why: "own" });
  });

  it("does not leave out a company whose name only starts with yours", () => {
    expect(hit(own("Kestrel"), at("Kestrel Sample Robotics", null))).toBeNull();
    expect(hit(own("Kestrel Sample Robotics"), at("Kestrel", null))).toBeNull();
  });

  it("uses the domain first, then the name", () => {
    const icp = own("Other Name", "kestrel.example.com");
    expect(hit(icp)).toMatchObject({ field: "company.domain", why: "own" });
  });

  it("leaves a lead with no company domain and no name to the rest of the rules", () => {
    expect(hit(own("Kestrel", "kestrel.example.com"), at("Somebody Else", null))).toBeNull();
  });

  it("changes nothing when no company is given", () => {
    expect(withOwnCompany(exampleIcp(), { name: "  ", website: "" })).toEqual(exampleIcp());
    expect(hit(exampleIcp())).toBeNull();
  });
});

describe("the leave-out list", () => {
  it("reads names and domains, one per line, from a pasted list", () => {
    const text = "Quarz Logistik GmbH\r\nhttps://www.Lumen.example.net/\n\n  Harbor Works ; harbor.example.org\n";
    expect(parseLeaveOut(text)).toEqual(["Quarz Logistik GmbH", "https://www.Lumen.example.net/", "Harbor Works", "harbor.example.org"]);
  });

  it("keeps a comma inside a name, and keeps each entry once", () => {
    expect(parseLeaveOut("Acme, Inc.\nacme, inc.\nACME, INC.")).toEqual(["Acme, Inc."]);
  });

  it("drops entries too short or too long to be a name, and stops at the limit", () => {
    expect(parseLeaveOut("x\n" + "y".repeat(101))).toEqual([]);
    expect(parseLeaveOut(Array.from({ length: MAX_LEAVE_OUT + 20 }, (_, i) => `Company number ${i}`).join("\n"))).toHaveLength(MAX_LEAVE_OUT);
  });

  it("leaves out a company named in the list, with the reason 'list'", () => {
    const icp = withOwnCompany(exampleIcp(), { leaveOut: "Competitor GmbH\nkestrel.example.com" });
    expect(hit(icp)).toEqual({ field: "company.domain", matched: "kestrel.example.com", why: "list" });
    expect(hit(icp, at("COMPETITOR Inc", null))).toEqual({ field: "company.name", matched: "COMPETITOR Inc", why: "list" });
    expect(hit(icp, at("Somebody Else", "shop.kestrel.example.com"))).toMatchObject({ why: "list" });
    expect(hit(icp, at("Somebody Else", "other.example.com"))).toBeNull();
  });

  it("says 'own' when a lead is both your company and on the list", () => {
    const icp = withOwnCompany(exampleIcp(), { website: "kestrel.example.com", leaveOut: "kestrel.example.com" });
    expect(hit(icp)).toMatchObject({ why: "own" });
  });
});

describe("in a ranked list", () => {
  const leads = [exampleLead(), at("Quarz Logistik", "quarz.example.com"), at("Harbor Works Inc", "harbor.example.org"), at("Lumen Sample", "lumen.example.net")];

  it("moves those leads to the left-out list, each with its reason", () => {
    const icp = withOwnCompany(exampleIcp(), { name: "Harbor Works", website: "www.quarz.example.com", leaveOut: "lumen.example.net" });
    const { ranked, excluded } = rankLeads(leads, icp);
    expect(ranked.map((r) => r.lead.company.name)).toEqual(["Kestrel Sample Robotics"]);
    expect(excluded.map((e) => [e.lead.company.name, e.why]).sort()).toEqual([
      ["Harbor Works Inc", "own"],
      ["Lumen Sample", "list"],
      ["Quarz Logistik", "own"],
    ]);
  });

  it("keeps an exclusion of the profile's own kind as it was (no reason)", () => {
    const icp = exampleIcp({ exclusions: { companyDomains: ["lumen.example.net"], industries: [], titleKeywords: [] } });
    const { excluded } = rankLeads(leads, icp);
    expect(excluded).toHaveLength(1);
    expect(excluded[0]).not.toHaveProperty("why");
  });
});

describe("in a confirmed profile", () => {
  it("is kept by the profile's own schema, with the website as the user typed it", () => {
    const icp = withOwnCompany(exampleIcp(), { name: "Kestrel", website: "https://www.kestrel.example.com", leaveOut: "Quarz\nlumen.example.net" });
    expect(icp.own).toEqual({ name: "Kestrel", website: "https://www.kestrel.example.com" });
    expect(icp.leaveOut).toEqual(["Quarz", "lumen.example.net"]);
    expect(icpSchema.parse(icp)).toEqual(icp);
  });

  it("leaves an old profile exactly as it was", () => {
    expect(icpSchema.parse(exampleIcp())).toEqual(exampleIcp());
    expect(withOwnCompany(exampleIcp(), {})).toEqual(exampleIcp());
  });
});

describe("in the saved lists (PF-83: nowhere else)", () => {
  const icp = withOwnCompany(exampleIcp(), { name: "Harbor Works", website: "https://harbor.example.org", leaveOut: "Lumen Sample\nquarz.example.com" });
  const leads = [exampleLead(), at("Quarz Logistik", "quarz.example.com"), at("Harbor Works Inc", "harbor.example.org")];
  const { ranked, excluded } = rankLeads(leads, icp);

  function keep(): KeyStore & { held: Map<string, string> } {
    const held = new Map<string, string>();
    return { held, getItem: (k) => held.get(k) ?? null, setItem: (k, v) => void held.set(k, v), removeItem: (k) => void held.delete(k), key: (i) => [...held.keys()][i] ?? null, get length() { return held.size; } };
  }

  it("keeps the company, the list and each left-out lead's reason in the browser's own storage, and reads them back", () => {
    const storage = keep();
    const saved = saveRanking(emptyWorkspace(), { icp, description: "We sell sample route software to carriers in Germany.", source: "demo", ranked, excluded }, new Date("2026-12-15T10:00:00Z"));
    expect(writeWorkspace(storage, saved)).toBe(true);
    const back = readWorkspace(storage);
    expect(back.profiles[0].icp.own).toEqual({ name: "Harbor Works", website: "https://harbor.example.org" });
    expect(back.profiles[0].icp.leaveOut).toEqual(["Lumen Sample", "quarz.example.com"]);
    const list = Object.values(back.lists)[0];
    expect(list.excluded.map((e) => [e.lead.company.name, e.why]).sort()).toEqual([
      ["Harbor Works Inc", "own"],
      ["Quarz Logistik", "list"],
    ]);
  });

  it("writes nothing to the browser but the one workspace entry", () => {
    const storage = keep();
    writeWorkspace(storage, saveRanking(emptyWorkspace(), { icp, description: "We sell sample route software to carriers in Germany.", source: "demo", ranked, excluded }, new Date()));
    expect([...storage.held.keys()]).toEqual([WORKSPACE_KEY]);
  });

  it("is the same saved entry for the same words, and another for another company", () => {
    const description = "We sell sample route software to carriers in Germany.";
    expect(profileIdOf(icp, description)).toBe(profileIdOf({ ...icp }, description));
    expect(profileIdOf(icp, description)).not.toBe(profileIdOf(exampleIcp(), description));
  });
});
