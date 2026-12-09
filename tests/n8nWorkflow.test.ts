import { execFileSync } from "node:child_process";
import { existsSync, readFileSync, statSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { isRepositoryPath, pathOf, referencesIn } from "./support/markdown";

// PF-63: the workflow that was really tried with n8n is kept in docs/n8n/ for anyone to import. It must hold nothing of the owner's: no
// Google document id, no address of an n8n Cloud trial, no credential id. The patterns are built from pieces so that this file does
// not match them itself.

const WORKFLOW = "docs/n8n/pipefinch-to-google-sheets.json";
const text = readFileSync(WORKFLOW, "utf8");
const workflow = JSON.parse(text) as {
  nodes: { name: string; type: string; parameters: Record<string, unknown>; credentials?: Record<string, Record<string, unknown>> }[];
  connections: Record<string, { main: { node: string }[][] }>;
};

/** A Google document id is 44 characters of letters, digits, "-" and "_". */
const GOOGLE_ID = new RegExp(`[A-Za-z0-9_-]{${40 + 4}}`);
/** An n8n Cloud trial has an address: a name, then "app" and n8n's own domain, or the name and the domain alone. */
const N8N_CLOUD_ADDRESS = new RegExp(`[a-z0-9-]+\\.(app\\.)?n8n\\.` + `cloud`, "i");

describe("the n8n workflow in docs/n8n/", () => {
  it("is the three steps that were tried, in order, with the origin and the path of the real try", () => {
    expect(workflow.nodes.map((n) => n.type)).toEqual(["n8n-nodes-base.webhook", "n8n-nodes-base.splitOut", "n8n-nodes-base.googleSheets"]);
    const [webhook, split, sheet] = workflow.nodes;
    expect(webhook.parameters).toMatchObject({ httpMethod: "POST", path: "pipefinch-leads", options: { allowedOrigins: "https://pipefinch.vercel.app" } });
    expect(split.parameters).toMatchObject({ fieldToSplitOut: "body.leads" });
    expect(sheet.parameters).toMatchObject({ operation: "append" });
    expect(workflow.connections[webhook.name].main[0][0].node).toBe(split.name);
    expect(workflow.connections[split.name].main[0][0].node).toBe(sheet.name);
  });

  it("holds a placeholder where the sheet's link goes, not a link", () => {
    const sheet = workflow.nodes[2].parameters as { documentId: { value: string } };
    expect(sheet.documentId.value).toBe("PASTE YOUR GOOGLE SHEET LINK HERE");
    expect(text).not.toMatch(/docs\.google\.com|drive\.google\.com/);
  });

  it("holds nothing that looks like a Google document id", () => {
    expect(text.match(GOOGLE_ID)?.[0]).toBeUndefined();
  });

  it("holds no credential id: a credential is a name to pick, nothing more", () => {
    const credentials = workflow.nodes.flatMap((n) => Object.values(n.credentials ?? {}));
    expect(credentials.length, "the Google credential is there, as a name").toBeGreaterThan(0);
    for (const credential of credentials) expect(Object.keys(credential)).toEqual(["name"]);
    expect(text).not.toMatch(/"(apiKey|accessToken|refreshToken|clientSecret|password)"/i);
  });

  it("holds no email address and no address of an n8n Cloud trial", () => {
    expect(text).not.toMatch(/[\w.+-]+@[\w-]+\.[\w.-]+/);
    expect(text.match(N8N_CLOUD_ADDRESS)?.[0]).toBeUndefined();
  });
});

describe("no committed file names an n8n Cloud trial", () => {
  // The files git holds, and the new ones it would hold at the next commit; not the ignored ones (private/ is not on GitHub).
  const tracked = execFileSync("git", ["ls-files", "-z", "--cached", "--others", "--exclude-standard"], { encoding: "utf8" })
    .split("\0")
    .filter((file) => file && existsSync(file) && !/\.(png|jpe?g|gif|webp|ico|woff2?)$/i.test(file));

  it("finds the files to look at, so that the check below cannot pass by finding nothing", () => {
    expect(tracked).toEqual(expect.arrayContaining(["README.md", WORKFLOW, "docs/CRM-WEBHOOK.md"]));
  });

  it("has no address of an n8n Cloud trial in any of them", () => {
    const found = tracked.filter((file) => N8N_CLOUD_ADDRESS.test(readFileSync(file, "utf8")));
    expect(found).toEqual([]);
  });
});

describe("docs/CRM-WEBHOOK.md records the real try", () => {
  const doc = readFileSync("docs/CRM-WEBHOOK.md", "utf8");
  const { pictures, links } = referencesIn(doc);

  it("has the section of the try, the import steps, and no longer says that no n8n has been tried", () => {
    expect(doc).toContain("## Tried with n8n on 2026-12-09");
    expect(doc).toContain("## Import the workflow");
    expect(doc).not.toContain("No CRM and no n8n has been tried");
  });

  it("shows the two pictures, each with words for it, each under 300 KB", () => {
    expect(pictures.map((p) => p.path)).toEqual(["n8n/n8n-workflow.png", "n8n/sheet-rows.png"]);
    for (const { alt, path } of pictures) {
      expect(alt.trim().length, `${path} has no alt text`).toBeGreaterThan(10);
      expect(existsSync(`docs/${path}`), path).toBe(true);
      expect(statSync(`docs/${path}`).size, path).toBeLessThanOrEqual(300 * 1024);
    }
  });

  it("links the workflow file, and every relative link and picture exists", () => {
    expect(links).toContain("n8n/pipefinch-to-google-sheets.json");
    for (const target of [...links, ...pictures.map((p) => p.path)].filter(isRepositoryPath)) {
      expect(existsSync(`docs/${pathOf(target)}`), target).toBe(true);
    }
  });

  it("keeps the own-computer steps, marked as not tried", () => {
    expect(doc).toContain("## Try it with n8n on your own computer");
    expect(doc).toMatch(/not tried on a computer of your own/i);
  });
});

describe("the README points to the try", () => {
  it("says it was tried with n8n and Google Sheets, with a link that exists (PF-65: in the short README's limits)", () => {
    const readme = readFileSync("README.md", "utf8");
    expect(readme).toContain("tried once, with n8n and Google Sheets ([how](docs/CRM-WEBHOOK.md))");
    expect(existsSync("docs/CRM-WEBHOOK.md")).toBe(true);
  });
});
