import type {
  ItemView,
  LocationView,
  WarehouseView,
} from "../../src/shared/model/views.ts";
import { fixtureItems, fixtureWarehouses } from "./inventoryViews.ts";

export const largeWarehouseId = "9007199254740993";

export const filterWarehouses: readonly WarehouseView[] = Object.freeze(
  [
    ...fixtureWarehouses,
    {
      id: largeWarehouseId,
      name: "Exact Warehouse",
      location: "Tampere",
      reportedItemCount: 0,
    },
  ].map((warehouse) => Object.freeze({ ...warehouse })),
);

const additionalLocations: readonly Omit<
  LocationView,
  "key" | "warehouseName"
>[] = [
  {
    warehouseId: "1",
    shelfRow: "B",
    shelfBay: "10",
    shelfLocation: "top",
    quantity: "0",
  },
  {
    warehouseId: "1",
    shelfRow: "a",
    shelfBay: "2",
    shelfLocation: "floor",
    quantity: null,
  },
  {
    warehouseId: "1",
    shelfRow: " A ",
    shelfBay: "2",
    shelfLocation: " top ",
    quantity: "-1.25",
  },
  {
    warehouseId: "1",
    shelfRow: "A",
    shelfBay: "10",
    shelfLocation: "10",
    quantity: null,
  },
  {
    warehouseId: largeWarehouseId,
    shelfRow: "A & B/é",
    shelfBay: "03",
    shelfLocation: "bin|left",
    quantity: "0.0001234567890123456789",
  },
];

/** Additional records for location filter edge cases. */
export const filterItems: readonly ItemView[] = Object.freeze(
  fixtureItems.map((item, index) => {
    const locations =
      index === 0
        ? [
            ...item.locations,
            ...additionalLocations.map((location) => ({
              ...location,
              key: JSON.stringify([
                item.id,
                location.warehouseId,
                location.shelfRow,
                location.shelfBay,
                location.shelfLocation,
              ]),
              warehouseName:
                filterWarehouses.find(
                  (warehouse) => warehouse.id === location.warehouseId,
                )?.name ?? null,
            })),
          ]
        : item.locations;
    return Object.freeze({
      ...item,
      nicknames: Object.freeze([...item.nicknames]),
      locations: Object.freeze(
        locations.map((location) => Object.freeze({ ...location })),
      ),
    });
  }),
);
