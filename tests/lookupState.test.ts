import { describe, expect, it } from "vitest";
import { lookupAfter, offersLookup } from "../app/results/lookupState";
import type { Lead } from "../lib/leads/types";
import { PROVIDER_MESSAGES } from "../lib/providers/messages";
import { ALL_EXAMPLE_LEADS } from "../lib/demo/exampleLeads";
import { emailLookupFor } from "../lib/email/lookup";

// PF-60 part B3: once a lookup is done, "Find email" is gone. Only a lookup that failed for the moment may be tried again.
// Every person here is invented.

const lead: Lead = ALL_EXAMPLE_LEADS.find((l) => !l.email && emailLookupFor(l).offered)!;
const email = { address: "jane.sample@example.com", status: "verified", source: "hunter" } as const;

describe("what a lookup's answer leaves in the panel", () => {
  it("keeps the address that was found", () => {
    expect(lookupAfter({ ok: true, email })).toEqual({ busy: false, email });
  });

  it("is done when there is no address: the message stays, and there is nothing to press again", () => {
    expect(lookupAfter({ ok: false, error: { kind: "no_match", message: PROVIDER_MESSAGES.hunter.no_match } })).toEqual({ busy: false, message: PROVIDER_MESSAGES.hunter.no_match, none: true });
  });

  it("is not done when the lookup failed for the moment", () => {
    expect(lookupAfter({ ok: false, error: { kind: "rate_limited", message: "Try again later." } })).toEqual({ busy: false, message: "Try again later.", none: false });
  });
});

describe("whether the panel offers Find email", () => {
  it("offers it before a lookup, while one runs and after one that failed", () => {
    expect(offersLookup(lead, { busy: false })).toBe(true);
    expect(offersLookup(lead, { busy: true })).toBe(true);
    expect(offersLookup(lead, { busy: false, message: "Try again later.", none: false })).toBe(true);
  });

  it("does not once an address was found, or none exists", () => {
    expect(offersLookup(lead, { busy: false, email })).toBe(false);
    expect(offersLookup(lead, { busy: false, message: PROVIDER_MESSAGES.hunter.no_match, none: true })).toBe(false);
  });

  it("does not for a lead whose record has an address already", () => {
    expect(offersLookup({ ...lead, email }, { busy: false })).toBe(false);
  });
});
