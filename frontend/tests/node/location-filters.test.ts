import assert from "node:assert/strict";
import { test } from "node:test";
import type { ItemView } from "../../src/shared/model/views.ts";
import type {
  FilterOption,
  LocationFilters,
} from "../../src/features/inventory/model.ts";
import { selectMatchingLocations } from "../../src/features/inventory/lib/selectMatchingLocations.ts";
import { buildFilterOptions } from "../../src/features/inventory/lib/buildFilterOptions.ts";
import { sortInventoryItems } from "../../src/features/inventory/lib/sortInventoryItems.ts";
import { parseInventoryQuery } from "../../src/app/routing/inventoryQuery.ts";
import {
  filterItems,
  filterWarehouses,
  largeWarehouseId,
} from "../fixtures/location-filter-fixtures.ts";

const noFilters: LocationFilters = Object.freeze({
  warehouseId: null,
  shelfRow: null,
  shelfBay: null,
  shelfLocation: null,
});
const filters = (changes: Partial<LocationFilters>): LocationFilters => ({
  ...noFilters,
  ...changes,
});
const values = (options: readonly FilterOption[]) =>
  options.map((option) => option.value);
const drillLocations = filterItems[0].locations;

test("location filters never combine matches from different warehouses, rows, bays, or positions", () => {
  for (const selection of [
    { warehouseId: "1", shelfRow: "B", shelfBay: "rack-west" },
    { warehouseId: "1", shelfRow: "A", shelfLocation: "top" },
    { warehouseId: "1", shelfRow: "A", shelfBay: "03", shelfLocation: "2" },
  ]) {
    assert.deepEqual(
      selectMatchingLocations(drillLocations, filters(selection)),
      [],
    );
  }
  assert.deepEqual(
    selectMatchingLocations(
      drillLocations,
      filters({
        warehouseId: "1",
        shelfRow: "A",
        shelfBay: "03",
        shelfLocation: "02",
      }),
    ),
    [drillLocations[0]],
  );
});

test("no filters retain every location; selection does not change the complete detail record", () => {
  const before = structuredClone(filterItems);
  assert.deepEqual(
    selectMatchingLocations(drillLocations, noFilters),
    drillLocations,
  );
  assert.deepEqual(
    selectMatchingLocations(filterItems[2].locations, noFilters),
    [],
  );
  assert.deepEqual(
    selectMatchingLocations([], filters({ warehouseId: "1" })),
    [],
  );
  const matching = selectMatchingLocations(
    drillLocations,
    filters({ warehouseId: "2" }),
  );
  assert.deepEqual(matching, [drillLocations[2]]);
  assert.equal(matching[0], drillLocations[2]);
  assert.deepEqual(filterItems, before);
});

test("leading zeros, case, whitespace, large IDs and special characters are exact identities", () => {
  for (const location of drillLocations) {
    assert.deepEqual(
      selectMatchingLocations(drillLocations, {
        warehouseId: location.warehouseId,
        shelfRow: location.shelfRow,
        shelfBay: location.shelfBay,
        shelfLocation: location.shelfLocation,
      }),
      [location],
    );
  }
  assert.deepEqual(
    selectMatchingLocations(drillLocations, filters({ warehouseId: "01" })),
    [],
  );
  assert.deepEqual(
    selectMatchingLocations(drillLocations, filters({ shelfRow: "" })),
    [],
  );
  assert.deepEqual(
    selectMatchingLocations(
      drillLocations,
      filters({ warehouseId: "9007199254740992" }),
    ),
    [],
  );
  const special = selectMatchingLocations(
    drillLocations,
    filters({ warehouseId: largeWarehouseId, shelfRow: "A & B/é" }),
  );
  assert.equal(special[0].quantity, "0.0001234567890123456789");
  assert.equal(
    selectMatchingLocations(
      drillLocations,
      filters({ shelfLocation: " top " }),
    )[0].quantity,
    "-1.25",
  );
});

test("a selected position can belong to multiple distinct items and ignores quantity truthiness", () => {
  const selected = filters({
    warehouseId: "1",
    shelfRow: "A",
    shelfBay: "03",
    shelfLocation: "02",
  });
  const matches = filterItems.flatMap((item) =>
    selectMatchingLocations(item.locations, selected),
  );
  assert.equal(matches.length, 2);
  assert.deepEqual(
    matches.map((location) => location.quantity),
    ["5", "2.500"],
  );
  assert.equal(
    selectMatchingLocations(drillLocations, filters({ shelfBay: "3" }))[0]
      .quantity,
    "0",
  );
  assert.equal(
    selectMatchingLocations(drillLocations, filters({ warehouseId: "2" }))[0]
      .quantity,
    null,
  );
});

test("filter options use only ancestors: warehouse -> row -> bay -> position", () => {
  const options = buildFilterOptions(
    filterItems,
    filterWarehouses,
    filters({
      warehouseId: "1",
      shelfRow: "A",
      shelfBay: "03",
      shelfLocation: "02",
    }),
  );
  assert.deepEqual(values(options.shelfRow), [" A ", "A", "a", "B"]);
  assert.deepEqual(values(options.shelfBay), ["03", "3", "10"]);
  assert.deepEqual(values(options.shelfLocation), ["02"]);
  assert.ok(options.shelfRow.every((option) => !option.unavailable));
  assert.equal(values(options.shelfRow).includes("A & B/é"), false);
  const otherBay = buildFilterOptions(
    filterItems,
    filterWarehouses,
    filters({ warehouseId: "1", shelfRow: "A", shelfBay: "3" }),
  );
  assert.deepEqual(values(otherBay.shelfLocation), ["2"]);
  const noWarehouse = buildFilterOptions(
    filterItems,
    filterWarehouses,
    filters({ shelfRow: "B" }),
  );
  assert.deepEqual(values(noWarehouse.shelfBay), ["10", "rack-west"]);
});

test("warehouse options include empty warehouses and unresolved references, using current metadata", () => {
  const options = buildFilterOptions(filterItems, filterWarehouses, noFilters);
  assert.equal(options.warehouseId.length, 5);
  assert.deepEqual(
    options.warehouseId.find((option) => option.value === "3"),
    {
      value: "3",
      label: `Empty Warehouse · ${filterWarehouses.find((entry) => entry.id === "3")!.location}`,
      unavailable: false,
    },
  );
  assert.deepEqual(
    options.warehouseId.find((option) => option.value === "999"),
    {
      value: "999",
      label: "Warehouse name unavailable",
      unavailable: true,
    },
  );
  const metadataUnavailable = buildFilterOptions(filterItems, [], noFilters);
  assert.equal(metadataUnavailable.warehouseId.length, 4);
  assert.ok(
    metadataUnavailable.warehouseId.every((option) => option.unavailable),
  );
  const renamed = buildFilterOptions(
    filterItems,
    [{ ...filterWarehouses[0], name: "Renamed" }],
    noFilters,
  );
  assert.equal(
    renamed.warehouseId.find((option) => option.value === "1")?.label,
    `Renamed · ${filterWarehouses[0].location}`,
  );
});

test("unknown selections stay visible without widening their child scope", () => {
  const unknownWarehouse = buildFilterOptions(
    filterItems,
    filterWarehouses,
    filters({ warehouseId: "404" }),
  );
  assert.deepEqual(
    unknownWarehouse.warehouseId.find((option) => option.value === "404"),
    {
      value: "404",
      label: "Warehouse name unavailable",
      unavailable: true,
    },
  );
  assert.deepEqual(unknownWarehouse.shelfRow, []);
  assert.deepEqual(unknownWarehouse.shelfBay, []);
  assert.deepEqual(unknownWarehouse.shelfLocation, []);
  const unknownRow = buildFilterOptions(
    filterItems,
    filterWarehouses,
    filters({
      warehouseId: "1",
      shelfRow: "removed row",
      shelfBay: "03",
      shelfLocation: "",
    }),
  );
  assert.deepEqual(
    unknownRow.shelfRow.find((option) => option.value === "removed row"),
    { value: "removed row", label: "removed row", unavailable: true },
  );
  assert.deepEqual(unknownRow.shelfBay, [
    { value: "03", label: "03", unavailable: true },
  ]);
  assert.deepEqual(unknownRow.shelfLocation, [
    { value: "", label: "", unavailable: true },
  ]);
  const missingBay = buildFilterOptions(
    filterItems,
    filterWarehouses,
    filters({ warehouseId: "1", shelfRow: "A", shelfBay: "missing" }),
  );
  assert.deepEqual(values(missingBay.shelfBay), ["03", "3", "10", "missing"]);
  assert.deepEqual(missingBay.shelfLocation, []);
});

test("options accept URL state but stay independent of search text and selected child results", () => {
  const selection = filters({
    warehouseId: "1",
    shelfRow: "A",
    shelfBay: "03",
  });
  const query = parseInventoryQuery(
    new URLSearchParams({
      q: "no such item",
      searchMode: "name",
      warehouseId: "1",
      shelfRow: "A",
      shelfBay: "03",
      view: "grid",
      sort: "name-desc",
    }),
  );
  assert.deepEqual(
    buildFilterOptions(filterItems, filterWarehouses, query),
    buildFilterOptions(filterItems, filterWarehouses, selection),
  );
  const badPosition = buildFilterOptions(filterItems, filterWarehouses, {
    ...selection,
    shelfLocation: "missing",
  });
  assert.deepEqual(values(badPosition.shelfBay), ["03", "3", "10"]);
  assert.deepEqual(values(badPosition.shelfLocation), ["02", "missing"]);
  assert.equal(badPosition.shelfLocation[1].unavailable, true);
});

test("empty snapshots and current edits/removals recompute options without cached results or mutation", () => {
  assert.deepEqual(buildFilterOptions([], [], noFilters), {
    warehouseId: [],
    shelfRow: [],
    shelfBay: [],
    shelfLocation: [],
  });
  assert.equal(
    buildFilterOptions([], filterWarehouses, noFilters).warehouseId.length,
    filterWarehouses.length,
  );
  const before = structuredClone(filterItems);
  buildFilterOptions(filterItems, filterWarehouses, noFilters);
  assert.deepEqual(filterItems, before);
  const noUnknownItem = filterItems.filter((item) => item.id !== "126");
  assert.equal(
    values(
      buildFilterOptions(noUnknownItem, filterWarehouses, noFilters)
        .warehouseId,
    ).includes("999"),
    false,
  );
  const selectedRemoved = buildFilterOptions(
    noUnknownItem,
    filterWarehouses,
    filters({ warehouseId: "999" }),
  );
  assert.equal(
    selectedRemoved.warehouseId.find((option) => option.value === "999")
      ?.unavailable,
    true,
  );
});

test("name sorting is numeric, deterministic, and uses ascending exact ID ties in both directions", () => {
  const item = (id: string, name: string): ItemView => ({
    ...filterItems[0],
    id,
    name,
  });
  const input = Object.freeze([
    item("20", "Drill 10"),
    item("10", "Drill 2"),
    item("2", "Drill 2"),
    item("9007199254740993", "Drill 2"),
    item("9007199254740992", "Drill 2"),
  ]);
  const ascending = sortInventoryItems(input);
  assert.deepEqual(
    ascending.map((record) => record.id),
    ["2", "10", "9007199254740992", "9007199254740993", "20"],
  );
  assert.deepEqual(
    sortInventoryItems(input, "name-desc").map((record) => record.id),
    ["20", "2", "10", "9007199254740992", "9007199254740993"],
  );
  assert.deepEqual(sortInventoryItems([...input].reverse()), ascending);
  assert.equal(input[0].name, "Drill 10");
  assert.equal(ascending[0], input[2]);
  assert.deepEqual(sortInventoryItems([]), []);
});

test("collator-equivalent labels have an exact text tie breaker and complete ties stay stable", () => {
  const input: readonly ItemView[] = [
    { ...filterItems[0], id: "3", name: "drill 3" },
    { ...filterItems[0], id: "2", name: "Drill 3" },
    { ...filterItems[0], id: "1", name: "Drill 03" },
  ];
  assert.deepEqual(
    sortInventoryItems(input).map((item) => item.name),
    ["Drill 03", "Drill 3", "drill 3"],
  );
  assert.deepEqual(
    sortInventoryItems(input, "name-desc").map((item) => item.name),
    ["drill 3", "Drill 3", "Drill 03"],
  );
  const first = { ...filterItems[0], name: "same", unit: "first" };
  const second = { ...first, unit: "second" };
  assert.deepEqual(sortInventoryItems([first, second]), [first, second]);
});

test("name sorting follows Finnish order: å, ä and ö come after z", () => {
  const names = ["Öljy", "Zebra", "Ääni", "Auto", "Åke", "Omena", "ääni 2"];
  const input = names.map((name, index): ItemView => ({
    ...filterItems[0],
    id: String(index),
    name,
  }));
  assert.deepEqual(
    sortInventoryItems(input).map((item) => item.name),
    ["Auto", "Omena", "Zebra", "Åke", "Ääni", "ääni 2", "Öljy"],
  );
  assert.deepEqual(
    sortInventoryItems(input, "name-desc").map((item) => item.name),
    ["Öljy", "ääni 2", "Ääni", "Åke", "Zebra", "Omena", "Auto"],
  );
});
