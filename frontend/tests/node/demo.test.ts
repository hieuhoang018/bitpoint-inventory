import assert from "node:assert/strict";
import { test } from "node:test";
import { demoItems, demoWarehouses } from "../../src/demo/fixtures.ts";
import {
  DemoActionError,
  type DemoActionErrorCode,
} from "../../src/demo/DemoActionError.ts";
import type { NewDemoItem } from "../../src/demo/model.ts";
import { createDemoInventory } from "../../src/demo/lib/createDemoInventory.ts";
import { createItem } from "../../src/demo/lib/createItem.ts";
import { updateItem } from "../../src/demo/lib/updateItem.ts";
import { deleteItem } from "../../src/demo/lib/deleteItem.ts";
import { createWarehouse } from "../../src/demo/lib/createWarehouse.ts";
import { updateWarehouse } from "../../src/demo/lib/updateWarehouse.ts";
import { deleteWarehouse } from "../../src/demo/lib/deleteWarehouse.ts";
import { getWarehouseCounts } from "../../src/features/warehouses/lib/getWarehouseCounts.ts";
import { matchAppRoute } from "../../src/app/routing/routes.ts";

function freeze<T>(value: T): T {
  if (value && typeof value === "object") {
    Object.freeze(value);
    Object.values(value).forEach(freeze);
  }
  return value;
}

function hasCode(code: DemoActionErrorCode) {
  return (error: unknown) =>
    error instanceof DemoActionError && error.code === code;
}

const values: NewDemoItem = freeze({
  name: "New drill",
  barcode: "00123456789",
  serialNumber: "SN123456", // No invented client-side serial uniqueness rule.
  price: "0.0001234567890123456789",
  unit: "kg",
  nicknames: ["Drill", "Cable, copper"],
  locations: [
    {
      warehouseId: "1",
      shelfRow: "A|B",
      shelfBay: "03",
      shelfLocation: "02",
      quantity: "0",
    },
    {
      warehouseId: "1",
      shelfRow: "A|B",
      shelfBay: "3",
      shelfLocation: "2",
      quantity: "2.500",
    },
    {
      warehouseId: "2",
      shelfRow: "rack-west",
      shelfBay: "BIN-A",
      shelfLocation: "x|y",
      quantity: "-1.25",
    },
    {
      warehouseId: "2",
      shelfRow: "rack-west",
      shelfBay: "BIN-A",
      shelfLocation: "empty",
      quantity: null,
    },
  ],
});

test("each demo mount gets fresh records, arrays and ID allocation without mutating fixtures", () => {
  const first = createDemoInventory();
  const second = createDemoInventory();
  assert.deepEqual(first, second);
  assert.notEqual(first.items, second.items);
  assert.notEqual(first.items[0], demoItems[0]);
  assert.notEqual(first.items[0].nicknames, demoItems[0].nicknames);
  assert.notEqual(first.items[0].locations[0], demoItems[0].locations[0]);
  assert.notEqual(first.warehouses[0], demoWarehouses[0]);
  const edited = updateItem(first, "123", { name: "Changed" });
  assert.equal(edited.items[0].name, "Changed");
  assert.deepEqual(createDemoInventory(), second);
});

test("item creation preserves precision, duplicate barcodes/serials, exact locations and null/zero quantities", () => {
  const initial = freeze(createDemoInventory());
  const next = createItem(initial, values);
  const item = next.items.at(-1)!;
  assert.equal(item.id, "9007199254740994");
  assert.deepEqual(matchAppRoute(`/items/${item.id}`), {
    name: "item-detail",
    itemId: item.id,
  });
  assert.equal(item.price, values.price);
  assert.equal(item.barcode, demoItems[0].barcode);
  assert.equal(item.serialNumber, demoItems[0].serialNumber);
  assert.equal(item.photographPath, null);
  assert.deepEqual(item.nicknames, values.nicknames);
  assert.notEqual(item.nicknames, values.nicknames);
  assert.deepEqual(
    item.locations.map((location) => location.quantity),
    ["0", "2.500", "-1.25", null],
  );
  assert.deepEqual(
    item.locations.map((location) => location.shelfBay),
    ["03", "3", "BIN-A", "BIN-A"],
  );
  assert.equal(item.locations[0].warehouseName, "Main Warehouse");
  assert.equal(new Set(item.locations.map((location) => location.key)).size, 4);
  assert.deepEqual(JSON.parse(item.locations[0].key), [
    item.id,
    "1",
    "A|B",
    "03",
    "02",
  ]);
  assert.equal(getWarehouseCounts(next.items, "1").itemCount, 3);
  assert.equal(getWarehouseCounts(next.items, "2").itemCount, 3);
  assert.equal(next.warehouses, initial.warehouses);
  assert.equal(initial.items.length, 4);
});

test("creation copies only supported domain fields and strips UI row IDs", () => {
  const input = {
    ...values,
    id: "42",
    photographPath: "/not-supported.png",
    supplier: "Ignored",
    locations: values.locations.map((location) => ({
      ...location,
      id: "field-array-id",
      key: "untrusted",
      warehouseName: "Outdated",
    })),
  };
  const state = createItem(createDemoInventory(), input);
  const item = state.items.at(-1)!;
  assert.notEqual(item.id, input.id);
  assert.equal(item.photographPath, null);
  assert.equal("supplier" in item, false);
  assert.equal("id" in item.locations[0], false);
  assert.notEqual(item.locations[0].key, "untrusted");
  assert.equal(item.locations[0].warehouseName, "Main Warehouse");
  input.locations[0].shelfBay = "mutated draft";
  assert.equal(item.locations[0].shelfBay, "03");
});

test("create allows no locations and checks any selected warehouses before allocating an ID", () => {
  const state = freeze(createDemoInventory());
  const emptyState = createDemoInventory({ items: [], warehouses: [] });
  const created = createItem(emptyState, { ...values, locations: [] });
  assert.deepEqual(created.items[0].locations, []);
  assert.equal(created.items[0].id, emptyState.nextItemId);
  assert.throws(
    () =>
      createItem(state, {
        ...values,
        locations: [{ ...values.locations[0], warehouseId: "999" }],
      }),
    hasCode("warehouse-not-found"),
  );
  assert.throws(
    () =>
      createItem(createDemoInventory({ items: [], warehouses: [] }), values),
    hasCode("warehouse-not-found"),
  );
  const afterRemoval = deleteWarehouse(state, "3");
  assert.throws(
    () =>
      createItem(afterRemoval, {
        ...values,
        locations: [{ ...values.locations[0], warehouseId: "3" }],
      }),
    hasCode("warehouse-not-found"),
  );
  assert.equal(createItem(state, values).items.at(-1)!.id, state.nextItemId);
});

test("scalar edits update supported fields, preserve null/zero and leave read-only data untouched", () => {
  const initial = freeze(createDemoInventory());
  const input = {
    name: "Renamed",
    barcode: null,
    price: "0",
    serialNumber: null,
    unit: "boxes",
    id: "different",
    nicknames: ["Updated nickname"],
    locations: [],
    photographPath: null,
    supplier: "Ignored",
  };
  const next = updateItem(initial, "123", input);
  const item = next.items[0];
  assert.equal(item.id, "123");
  assert.equal(item.name, "Renamed");
  assert.equal(item.barcode, null);
  assert.equal(item.price, "0");
  assert.equal(item.serialNumber, null);
  assert.equal(item.unit, "boxes");
  assert.equal(item.locations, initial.items[0].locations); // Unit labels never convert amounts.
  assert.deepEqual(item.nicknames, ["Updated nickname"]);
  assert.equal(item.photographPath, initial.items[0].photographPath);
  assert.equal("supplier" in item, false);
  assert.equal(next.items[1], initial.items[1]);
  assert.equal(next.warehouses, initial.warehouses);
  const cleared = updateItem(next, "123", {
    price: null,
    unit: null,
    nicknames: [],
  });
  assert.equal(cleared.items[0].price, null);
  assert.equal(cleared.items[0].unit, null);
  assert.deepEqual(cleared.items[0].nicknames, []);
  assert.equal(cleared.items[0].name, "Renamed");
  assert.equal(updateItem(initial, "123", {}), initial);
  assert.equal(
    updateItem(initial, "123", { name: initial.items[0].name }),
    initial,
  );
  assert.throws(
    () => updateItem(initial, "missing", { name: "Lost" }),
    hasCode("item-not-found"),
  );
});

test("a single-field update preserves untouched values including precise prices and locationless items", () => {
  const initial = freeze(createDemoInventory());
  const next = updateItem(initial, "124", { barcode: "0000" });
  assert.deepEqual(next.items[1], { ...initial.items[1], barcode: "0000" });
  assert.deepEqual(
    updateItem(next, "9007199254740993", { name: "Kit" }).items[2],
    {
      ...initial.items[2],
      name: "Kit",
    },
  );
});

test("item deletion removes every location globally, preserves other items, and is idempotent", () => {
  const initial = freeze(createDemoInventory());
  const next = deleteItem(initial, "123");
  assert.equal(
    next.items.some((item) => item.id === "123"),
    false,
  );
  assert.equal(next.items.flatMap((item) => item.locations).length, 4);
  assert.equal(getWarehouseCounts(next.items, "1").itemCount, 1);
  assert.equal(getWarehouseCounts(next.items, "2").itemCount, 1);
  assert.equal(next.items[0], initial.items[1]);
  assert.equal(next.warehouses, initial.warehouses);
  assert.equal(deleteItem(next, "123"), next);
});

test("demo IDs never round, collide, reuse deleted IDs, or resolve unknown warehouse references", () => {
  const initial = freeze(createDemoInventory());
  const first = createItem(initial, values);
  const firstId = first.items.at(-1)!.id;
  const second = createItem(deleteItem(first, firstId), values);
  assert.equal(second.items.at(-1)!.id, "9007199254740995");
  const warehouse = createWarehouse(second, { name: "New", location: "Here" });
  const warehouseId = warehouse.warehouses.at(-1)!.id;
  assert.equal(warehouseId, "1000");
  assert.deepEqual(matchAppRoute(`/warehouses/${warehouseId}/edit`), {
    name: "warehouse-edit",
    warehouseId,
  });
  assert.equal(warehouse.items, second.items);
  assert.equal(
    warehouse.items.find((item) => item.id === "126")!.locations[0]
      .warehouseName,
    null,
  );
  const recreated = createWarehouse(deleteWarehouse(warehouse, warehouseId), {
    name: "New",
    location: "Here",
  });
  assert.equal(recreated.warehouses.at(-1)!.id, "1001");
  const empty = createDemoInventory({ items: [], warehouses: [] });
  assert.equal(
    createWarehouse(empty, { name: "First", location: "Here" }).warehouses[0]
      .id,
    "1",
  );
});

test("warehouse creation and edits allow name/location only, keep counts separate and propagate renamed lookups", () => {
  const initial = freeze(createDemoInventory());
  const created = createWarehouse(initial, { ...initial.warehouses[0] });
  assert.equal(created.warehouses.at(-1)!.reportedItemCount, 0);
  assert.equal(created.warehouses.at(-1)!.name, initial.warehouses[0].name); // Duplicate names allowed.
  const input = {
    name: "Renamed warehouse",
    location: "New address",
    id: "999",
    reportedItemCount: 0,
  };
  const next = updateWarehouse(initial, "1", input);
  assert.deepEqual(next.warehouses[0], {
    ...initial.warehouses[0],
    name: input.name,
    location: input.location,
  });
  assert.equal(next.warehouses[1], initial.warehouses[1]);
  assert.equal(next.items[2], initial.items[2]);
  assert.equal(next.items[3], initial.items[3]);
  for (const item of next.items) {
    for (const location of item.locations) {
      const original = initial.items
        .flatMap((record) => record.locations)
        .find((record) => record.key === location.key)!;
      assert.deepEqual(
        location,
        location.warehouseId === "1"
          ? { ...original, warehouseName: input.name }
          : original,
      );
    }
  }
  assert.equal(
    updateWarehouse(initial, "1", { location: "Only address" }).items,
    initial.items,
  );
  assert.equal(updateWarehouse(initial, "1", {}), initial);
  assert.throws(
    () => updateWarehouse(initial, "missing", { name: "Lost" }),
    hasCode("warehouse-not-found"),
  );
});

test("warehouse deletion checks references even with zero/untracked quantities, and blocks contradictory counts", () => {
  const initial = freeze(createDemoInventory());
  assert.throws(
    () => deleteWarehouse(initial, "1"),
    hasCode("warehouse-in-use"),
  );
  const unreferenced = deleteItem(deleteItem(initial, "123"), "124");
  assert.throws(
    () => deleteWarehouse(unreferenced, "1"),
    hasCode("warehouse-count-conflict"),
  );
  const empty = deleteWarehouse(initial, "3");
  assert.equal(
    empty.warehouses.some((warehouse) => warehouse.id === "3"),
    false,
  );
  assert.equal(empty.items, initial.items);
  assert.equal(deleteWarehouse(empty, "3"), empty);
  for (const quantity of [null, "0", "-1.25"]) {
    const withItem = createItem(initial, {
      ...values,
      locations: [{ ...values.locations[0], warehouseId: "3", quantity }],
    });
    assert.equal(withItem.warehouses[2].reportedItemCount, 0);
    assert.throws(
      () => deleteWarehouse(withItem, "3"),
      hasCode("warehouse-in-use"),
    );
    const afterDelete = deleteItem(withItem, withItem.items.at(-1)!.id);
    assert.equal(deleteWarehouse(afterDelete, "3").warehouses.length, 2);
  }
});
