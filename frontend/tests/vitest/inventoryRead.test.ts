import { describe, expect, it } from "vitest";
import {
  decodeInventoryItems,
  decodeInventoryWarehouses,
} from "../../src/features/inventory/api/inventoryRead";
import {
  liveItem,
  liveWarehouse,
  locationlessItem,
} from "../fixtures/liveInventory";

describe("live inventory response decoding", () => {
  it("preserves text IDs, decimals, labels, barcodes and every location", () => {
    const [item] = decodeInventoryItems([liveItem]);
    expect(item).toMatchObject({
      id: liveItem.id,
      barcode: "00123456789",
      price: liveItem.price,
      nicknames: ["Copper wire"],
      photographPath: `/api/images/${liveItem.id}/reel%20photo.webp`,
    });
    expect(item.locations).toHaveLength(2);
    expect(item.locations[0]).toEqual({
      key: JSON.stringify([liveItem.id, liveWarehouse.id, " A ", "03", "02"]),
      warehouseId: liveWarehouse.id,
      warehouseName: null,
      shelfRow: " A ",
      shelfBay: "03",
      shelfLocation: "02",
      quantity: "2.500",
    });
    expect(item.locations[1]).toMatchObject({
      warehouseId: "17",
      quantity: "0",
    });
  });

  it("normalizes null SQL aggregates and omitted nullable metadata", () => {
    expect(decodeInventoryItems([locationlessItem])[0]).toEqual({
      id: "2",
      name: locationlessItem.name,
      barcode: null,
      serialNumber: null,
      price: null,
      unit: null,
      photographPath: null,
      nicknames: [],
      locations: [],
    });
  });

  it.each([
    null,
    undefined,
    0,
    -2.5,
    "-0.000000000000000001",
    "9007199254740993.25",
  ])("preserves the meaning of quantity %s", (quantity) => {
    const [item] = decodeInventoryItems([
      {
        ...liveItem,
        id: 1,
        price: 0,
        locations: [
          {
            ...liveItem.locations[0],
            warehouseId: 3,
            shelfBay: 3,
            shelfLocation: 2,
            quantity,
          },
        ],
      },
    ]);
    expect(item.id).toBe("1");
    expect(item.price).toBe("0");
    expect(item.locations[0]).toMatchObject({
      warehouseId: "3",
      shelfBay: "3",
      shelfLocation: "2",
      quantity: quantity == null ? null : String(quantity),
    });
  });

  it.each([
    { id: Number.MAX_SAFE_INTEGER + 1 },
    { id: "9223372036854775808" },
    { id: "1.5" },
    { name: "   " },
    { barcode: 123 },
    { price: "NaN" },
    { nicknames: undefined },
    { nicknames: [null] },
    { locations: undefined },
    { locations: [null] },
    {
      locations: [
        { ...liveItem.locations[0], warehouseId: Number.MAX_SAFE_INTEGER + 1 },
      ],
    },
    { locations: [{ ...liveItem.locations[0], shelfRow: null }] },
    { locations: [{ ...liveItem.locations[0], quantity: "Infinity" }] },
  ])("rejects malformed members instead of dropping them: %j", (patch) => {
    expect(() =>
      decodeInventoryItems([locationlessItem, { ...liveItem, ...patch }]),
    ).toThrow();
  });

  it("decodes warehouse text counts and IDs without changing source records", () => {
    expect(decodeInventoryWarehouses([liveWarehouse])).toEqual([
      {
        id: liveWarehouse.id,
        name: liveWarehouse.name,
        location: "Tampere",
        reportedItemCount: 1,
      },
    ]);
    expect(liveWarehouse.itemCount).toBe("1");
    expect(decodeInventoryItems([])).toEqual([]);
  });

  it.each(["-1", "1.5", "9007199254740992", undefined])(
    "rejects invalid warehouse counts %s",
    (itemCount) => {
      expect(() =>
        decodeInventoryWarehouses([{ ...liveWarehouse, itemCount }]),
      ).toThrow();
    },
  );
});
