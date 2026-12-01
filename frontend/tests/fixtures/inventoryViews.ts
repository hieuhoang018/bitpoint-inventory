import type { ItemView, LocationView, WarehouseView } from "@/shared/model";
import { getWarehouseName } from "@/shared/lib/getWarehouseName";

// Normalized display examples from fixtures/api; these are not live API responses.
export const fixtureWarehouses: readonly WarehouseView[] = [
  {
    id: "1",
    name: "Main Warehouse",
    location: "Helsinki",
    reportedItemCount: 152,
  },
  {
    id: "2",
    name: "Secondary Warehouse",
    location: "Espoo",
    reportedItemCount: 84,
  },
  {
    id: "3",
    name: "Empty Warehouse",
    location: "Vantaa",
    reportedItemCount: 0,
  },
];

function fixtureLocation(
  itemId: string,
  location: Omit<LocationView, "key" | "warehouseName">,
): LocationView {
  return {
    ...location,
    key: JSON.stringify([
      itemId,
      location.warehouseId,
      location.shelfRow,
      location.shelfBay,
      location.shelfLocation,
    ]),
    warehouseName: getWarehouseName(location.warehouseId, fixtureWarehouses),
  };
}

export const fixtureItems: readonly ItemView[] = [
  {
    id: "123",
    name: "Cordless Drill",
    barcode: "00123456789",
    price: "149.9",
    serialNumber: "SN123456",
    unit: "pieces",
    photographPath: "/images/123.jpg",
    nicknames: ["Drill", "Power drill"],
    locations: [
      fixtureLocation("123", {
        warehouseId: "1",
        shelfRow: "A",
        shelfBay: "03",
        shelfLocation: "02",
        quantity: "5",
      }),
      fixtureLocation("123", {
        warehouseId: "1",
        shelfRow: "A",
        shelfBay: "3",
        shelfLocation: "2",
        quantity: "0",
      }),
      fixtureLocation("123", {
        warehouseId: "2",
        shelfRow: "B",
        shelfBay: "rack-west",
        shelfLocation: "BIN-A",
        quantity: null,
      }),
    ],
  },
  {
    id: "124",
    name: "Cable reel",
    barcode: "00123456789",
    price: "0.0001234567890123456789",
    serialNumber: null,
    unit: "kg",
    photographPath: null,
    nicknames: ["Cable, copper"],
    locations: [
      fixtureLocation("124", {
        warehouseId: "1",
        shelfRow: "A",
        shelfBay: "03",
        shelfLocation: "02",
        quantity: "2.500",
      }),
      fixtureLocation("124", {
        warehouseId: "2",
        shelfRow: "B",
        shelfBay: "rack-west",
        shelfLocation: "BIN-A",
        quantity: "-1.25",
      }),
    ],
  },
  {
    id: "9007199254740993",
    name: "Service kit",
    barcode: null,
    price: null,
    serialNumber: null,
    unit: null,
    photographPath: null,
    nicknames: [],
    locations: [],
  },
  {
    id: "126",
    name: "Fasteners",
    barcode: null,
    price: "0",
    serialNumber: null,
    unit: null,
    photographPath: "/images/missing.jpg",
    nicknames: [],
    locations: [
      fixtureLocation("126", {
        warehouseId: "999",
        shelfRow: "A|B",
        shelfBay: "03",
        shelfLocation: "bin|left",
        quantity: "0",
      }),
      fixtureLocation("126", {
        warehouseId: "999",
        shelfRow: "A",
        shelfBay: "B|03",
        shelfLocation: "bin|left",
        quantity: null,
      }),
    ],
  },
];
