import { describe, expect, it } from "vitest";
import { idPart } from "../../src/foundations/dom-id";

describe("idPart", () => {
  it("keeps letters, digits and hyphens", () => {
    expect(idPart("Tab-2")).toBe("Tab-2");
  });
  it("encodes every other character, one to one", () => {
    expect(idPart("a b")).not.toBe(idPart("a_b"));
    expect(idPart('say "hi"')).toMatch(/^[A-Za-z0-9_-]+$/);
    expect(idPart("x]'\\")).toMatch(/^[A-Za-z0-9_-]+$/);
    expect(idPart("é")).not.toBe(idPart("e"));
  });
});
