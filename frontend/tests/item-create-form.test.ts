import assert from "node:assert/strict";
import { test } from "node:test";
import { createItemFormSchema, emptyLocation, type ItemFormDraft } from "../src/features/inventory/lib/itemCreateForm.ts";

const schema = createItemFormSchema(new Set(["1", "9007199254740993"]));
const draft: ItemFormDraft = {
  name: "  New item  ", barcode: "001234", price: "0.0001234567890123456789", serialNumber: "", unit: "kg",
  nicknames: [{ value: "Cable, copper" }, { value: "" }, { value: " cable " }],
  locations: [
    { warehouseId: "1", shelfRow: " A ", shelfBay: "03", shelfLocation: "02", quantity: "0" },
    { warehouseId: "1", shelfRow: "A", shelfBay: "3", shelfLocation: "2", quantity: "-.50" },
    { warehouseId: "9007199254740993", shelfRow: "rack-west", shelfBay: "BIN", shelfLocation: "upper", quantity: "" },
  ],
};

test("item form produces domain values without losing text, precision, null or zero", () => {
  const item = schema.parse(draft);
  assert.equal(item.name, "New item");
  assert.equal(item.barcode, "001234");
  assert.equal(item.price, "0.0001234567890123456789");
  assert.equal(item.serialNumber, null);
  assert.deepEqual(item.nicknames, ["Cable, copper", "cable"]);
  assert.deepEqual(item.locations.map((location) => location.quantity), ["0", "-0.5", null]);
  assert.deepEqual(item.locations.map((location) => location.shelfBay), ["03", "3", "BIN"]);
  assert.equal(item.locations[2].warehouseId, "9007199254740993");
  assert.ok(item.locations.every((location) => !("id" in location)));
  assert.deepEqual(emptyLocation(), { warehouseId: "", shelfRow: "", shelfBay: "", shelfLocation: "", quantity: "" });
});

test("required, decimal, duplicate and missing-reference issues identify registered fields", () => {
  const cases: [Partial<ItemFormDraft>, string][] = [
    [{ name: " " }, "name"], [{ price: "1,2" }, "price"], [{ price: "1e3" }, "price"],
    [{ nicknames: [{ value: " cable " }, { value: "cable" }] }, "nicknames.1.value"],
    [{ locations: [] }, "locations"],
    [{ locations: [emptyLocation()] }, "locations.0.warehouseId"],
    [{ locations: [{ ...draft.locations[0], warehouseId: "999" }] }, "locations.0.warehouseId"],
    [{ locations: [draft.locations[0], { ...draft.locations[0], quantity: "5" }] }, "locations.1.shelfLocation"],
    [{ locations: [{ ...draft.locations[0], quantity: "-" }] }, "locations.0.quantity"],
  ];
  for (const [changes, path] of cases) {
    const parsed = schema.safeParse({ ...draft, ...changes });
    assert.equal(parsed.success, false, path);
    if (!parsed.success) assert.ok(parsed.error.issues.some((issue) => issue.path.join(".") === path), path);
  }
  assert.equal(schema.safeParse({ ...draft, nicknames: [{ value: "Cable" }, { value: "cable" }] }).success, true);
});
