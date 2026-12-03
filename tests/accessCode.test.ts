import { describe, expect, it, vi } from "vitest";
import { register } from "@/instrumentation";
import { checkAccess } from "@/lib/access/check";
import { accessCodeProblem, MIN_ACCESS_CODE_LENGTH } from "@/lib/access/codeRule";

const LONG = "invented-code-of-24-char"; // exactly 24
const SHORT = "invented-code-of-23-cha"; // one less

describe("the length of the access code", () => {
  it("must be 24 characters or more", () => {
    expect(MIN_ACCESS_CODE_LENGTH).toBe(24);
    expect([LONG.length, SHORT.length]).toEqual([24, 23]);
    expect(accessCodeProblem(LONG)).toBeNull();
    expect(accessCodeProblem(SHORT)).not.toBeNull();
  });

  it.each([undefined, "", "   "])("is not asked of a code that is not set (%j)", (unset) => {
    expect(accessCodeProblem(unset)).toBeNull();
  });

  it("does not count spaces around the code", () => {
    expect(accessCodeProblem(`   ${SHORT}   `)).not.toBeNull();
    expect(accessCodeProblem(`  ${LONG}  `)).toBeNull();
  });

  it("names the variable and never the value", () => {
    const problem = accessCodeProblem(SHORT)!;
    expect(problem).toContain("PIPEFINCH_ACCESS_CODE");
    expect(problem).toContain("24");
    expect(problem).not.toContain(SHORT);
  });
});

describe("server start", () => {
  it("is refused with a short code, without showing it", () => {
    vi.stubEnv("PIPEFINCH_ACCESS_CODE", SHORT);
    expect(() => register()).toThrowError(accessCodeProblem(SHORT)!);
  });

  it("goes through with a long code or none", () => {
    expect(() => register()).not.toThrow();
    vi.stubEnv("PIPEFINCH_ACCESS_CODE", LONG);
    expect(() => register()).not.toThrow();
  });
});

describe("a short code that got through anyway", () => {
  it("opens nothing, even to someone who sends it", () => {
    expect(checkAccess(SHORT, SHORT)).toBe("none");
    expect(checkAccess(LONG, LONG)).toBe("granted");
    expect(checkAccess(LONG, SHORT)).toBe("wrong");
    expect(checkAccess(LONG, null)).toBe("none");
  });
});
