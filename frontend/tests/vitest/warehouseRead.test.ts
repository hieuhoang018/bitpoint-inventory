import { describe, expect, it } from "vitest";
import { warehouseReadSchema } from "../../src/shared/utils/schemas/warehouse.schema";

describe("warehouse API read boundary", () => {
  it("decodes the backend's textual BIGINT id and count without losing identity", () => {
    expect(
      warehouseReadSchema.parse({
        id: "9007199254740993",
        name: " Central ",
        location: "Helsinki",
        itemCount: "2",
      }),
    ).toEqual({
      id: "9007199254740993",
      name: " Central ",
      location: "Helsinki",
      itemCount: 2,
    });
  });

  it("accepts safe numeric reads and keeps zero counts", () => {
    expect(
      warehouseReadSchema.parse({
        id: 2,
        name: "Empty",
        location: "Espoo",
        itemCount: 0,
      }),
    ).toEqual({ id: "2", name: "Empty", location: "Espoo", itemCount: 0 });
  });

  it.each([
    { id: 9007199254740992 },
    { id: "01" },
    { id: "-1" },
    { id: "9223372036854775808" },
    { itemCount: undefined },
    { itemCount: "-1" },
    { itemCount: "1.5" },
    { itemCount: "9007199254740992" },
    { itemCount: -1 },
    { name: " " },
    { location: null },
  ])("rejects invalid or incomplete warehouse fields: %j", (invalid) => {
    expect(
      warehouseReadSchema.safeParse({
        id: "1",
        name: "Central",
        location: "Helsinki",
        itemCount: "0",
        ...invalid,
      }).success,
    ).toBe(false);
  });
});
