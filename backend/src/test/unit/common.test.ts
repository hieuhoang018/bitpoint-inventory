import { describe, expect, it } from "vitest";
import { isValidId } from "../../common/common.js";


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