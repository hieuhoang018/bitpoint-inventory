import assert from "node:assert/strict";
import { test } from "node:test";
import { demoItems, demoWarehouses } from "../../src/demo/fixtures.ts";
import { formatQuantity } from "../../src/features/inventory/lib/formatQuantity.ts";
import { getWarehouseCounts } from "../../src/features/warehouses/lib/getWarehouseCounts.ts";
import { getWarehouseName } from "../../src/shared/lib/getWarehouseName.ts";

test("warehouse counts count a multi-location item once and keep exact row labels", () => {
  assert.deepEqual(getWarehouseCounts(demoItems, "1"), {
    itemCount: 2,
    rowCount: 1,
  });
  assert.deepEqual(getWarehouseCounts(demoItems, "2"), {
    itemCount: 2,
    rowCount: 1,
  });
  assert.deepEqual(getWarehouseCounts(demoItems, "3"), {
    itemCount: 0,
    rowCount: 0,
  });
  assert.deepEqual(getWarehouseCounts([], "1"), { itemCount: 0, rowCount: 0 });
  assert.deepEqual(
    getWarehouseCounts(
      [
        {
          ...demoItems[0],
          locations: [
            { ...demoItems[0].locations[0], shelfRow: "03" },
            { ...demoItems[0].locations[1], shelfRow: "3" },
          ],
        },
      ],
      "1",
    ),
    { itemCount: 1, rowCount: 2 },
  );
});

test("warehouse lookup uses current metadata and never substitutes a missing ID", () => {
  assert.equal(getWarehouseName("1", demoWarehouses), "Main Warehouse");
  assert.equal(getWarehouseName("999", demoWarehouses), null);
  assert.equal(getWarehouseName("01", demoWarehouses), null);
  assert.equal(getWarehouseName("1", []), null);
  assert.equal(
    getWarehouseName("1", [{ ...demoWarehouses[0], name: "Renamed" }]),
    "Renamed",
  );
  assert.deepEqual(getWarehouseCounts(demoItems, "999"), {
    itemCount: 1,
    rowCount: 2,
  });
});

test("quantities preserve null, zero, signs, decimal precision, and missing units", () => {
  assert.equal(formatQuantity(null, "kg"), "Not tracked");
  assert.equal(formatQuantity("0", "pieces"), "0 pieces");
  assert.equal(formatQuantity("2.500", "kg"), "2.500 kg");
  assert.equal(formatQuantity("-1.25", "kg"), "-1.25 kg");
  assert.equal(formatQuantity("0", null), "0 (unit not set)");
  assert.equal(
    formatQuantity("0.0001234567890123456789", ""),
    "0.0001234567890123456789 (unit not set)",
  );
});

test("display fixtures retain all locations and normalize omitted nullable fields", () => {
  assert.equal(demoItems.length, 4);
  const locations = demoItems.flatMap((item) => item.locations);
  assert.equal(locations.length, 7);
  assert.equal(new Set(locations.map((location) => location.key)).size, 7);
  assert.notEqual(demoItems[0].locations[0].key, demoItems[0].locations[1].key);
  assert.equal(demoItems[0].locations[0].shelfBay, "03");
  assert.equal(demoItems[0].locations[1].shelfBay, "3");
  assert.equal(demoItems[0].barcode, "00123456789");
  assert.equal(demoItems[1].barcode, demoItems[0].barcode);
  assert.equal(demoItems[1].price, "0.0001234567890123456789");
  assert.equal(demoItems[2].id, "9007199254740993");
  assert.deepEqual(demoItems[2].locations, []);
  assert.equal(demoItems[2].barcode, null);
  assert.equal(demoItems[3].locations[1].quantity, null);
  assert.equal(demoItems[3].locations[0].warehouseName, null);
  assert.equal(demoWarehouses[0].reportedItemCount, 152);
});
