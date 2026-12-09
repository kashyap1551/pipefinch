import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { OG } from "@/app/ogColours";
import { UI } from "@/app/wording";
import Image, { alt, contentType, size } from "@/app/opengraph-image";
import { SITE_METADATA, SITE_URL } from "@/app/siteMetadata";

// PF-67: what appears when a link to the site is pasted into a chat. The live walk found no preview picture (no og:image) and no site
// name. The picture is made by code from words that are already approved (UI.landingPromise); the address is the live site's, so that
// the picture's address is absolute whatever host builds the page.

describe("a pasted link", () => {
  it("has the live site's address as its base, so that the preview picture's address is absolute", () => {
    expect(SITE_URL).toBe("https://pipefinch.vercel.app");
    expect(String(SITE_METADATA.metadataBase)).toBe("https://pipefinch.vercel.app/");
  });

  it("names the site and asks for a large picture", () => {
    expect(SITE_METADATA.openGraph).toMatchObject({ type: "website", siteName: "Pipefinch" });
    expect(SITE_METADATA.twitter).toMatchObject({ card: "summary_large_image" });
  });

  it("keeps the description the owner approved", () => {
    expect(SITE_METADATA.description).toBe(UI.description);
  });

  it("draws the picture in the website's own navy", () => {
    const css = readFileSync("app/globals.css", "utf8");
    const navy = css.slice(css.indexOf(".navy {"));
    for (const [name, value] of Object.entries(OG)) expect(navy, `${name} ${value}`).toContain(value.replace(/ /g, ""));
  });

  it("has a preview picture of the size chat apps expect, with a text for those who cannot see it", () => {
    expect(size).toEqual({ width: 1200, height: 630 });
    expect(contentType).toBe("image/png");
    expect(alt).toContain(UI.landingPromise);
    expect(typeof Image).toBe("function");
  });
});
