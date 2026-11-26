import { describe, expect, it } from "vitest";
import { isValidId, parsePagination } from "../../common/common.js";

describe("parsePagination", () => {
  it("returns null pagination when neither page nor limit is given", () => {
    expect(parsePagination({})).toEqual({ ok: true, pagination: null });
  });

  it("computes limit and offset from page and limit", () => {
    expect(parsePagination({ page: "3", limit: "10" })).toEqual({
      ok: true,
      pagination: { limit: 10, offset: 20 },
    });
  });

  it("defaults page to 1 and limit to 20", () => {
    expect(parsePagination({ limit: "5" })).toEqual({
      ok: true,
      pagination: { limit: 5, offset: 0 },
    });
    expect(parsePagination({ page: "2" })).toEqual({
      ok: true,
      pagination: { limit: 20, offset: 20 },
    });
  });

  it.each([
    { page: "0" },
    { page: "-1" },
    { page: "abc" },
    { page: "" },
    { page: ["1", "2"] },
    { limit: "0" },
    { limit: "101" },
    { limit: "1.5" },
  ])("rejects invalid input: %o", (query) => {
    expect(parsePagination(query).ok).toBe(false);
  });
});

describe("isValidId", () => {
  it("accepts a valid positive integer ID", () => {
    expect(isValidId("1")).toBe(true);
    expect(isValidId("123")).toBe(true);
  });

  it.each(["0", "-1", "1.5", "abc", "", "01", "1a"])(
    "rejects invalid ID: %s",
    (id) => {
      expect(isValidId(id)).toBe(false);
    },
  );
});
