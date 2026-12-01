import assert from "node:assert/strict";
import { test } from "node:test";
import { fixtureItems } from "../fixtures/inventoryViews.ts";
import { buildItemPatch } from "../../src/shared/lib/patch.ts";
import { buildItemChanges } from "../../src/shared/lib/buildItemChanges.ts";
import { itemEditSchema } from "../../src/shared/utils/schemas/item-edit.schema.ts";
import {
  canonicalDecimalTextSchema,
  decimalTextSchema,
} from "../../src/shared/utils/schemas/shared.schema.ts";
import { itemEditValues } from "../../src/features/inventory/lib/itemEditValues.ts";

test("edits omit unchanged scalars and read-only fields", () => {
  const baseline = fixtureItems[0];
  const draft = {
    ...itemEditValues(baseline),
    name: "  Updated drill  ",
    locations: [],
    photographPath: "/new.png",
    id: "another",
  };
  assert.deepEqual(buildItemChanges(draft, baseline), {
    name: "Updated drill",
  });
  assert.deepEqual(buildItemPatch(draft, baseline), { name: "Updated drill" });
});

test("edits nicknames by trimming entries and allows clearing them", () => {
  const baseline = fixtureItems[0];
  const draft = {
    ...itemEditValues(baseline),
    nicknames: [{ value: "  Impact driver  " }, { value: "   " }],
  };

  assert.deepEqual(buildItemChanges(draft, baseline), {
    nicknames: ["Impact driver"],
  });
  assert.deepEqual(buildItemPatch(draft, baseline), {
    nicknames: ["Impact driver"],
  });
  assert.deepEqual(
    buildItemPatch({ ...itemEditValues(baseline), nicknames: [] }, baseline),
    { nicknames: [] },
  );
});

test("edits ID-less multi-location items without treating stored locations as new", () => {
  const originalLocation = fixtureItems[0].locations[0];
  const baseline = {
    ...fixtureItems[0],
    locations: [
      originalLocation,
      { ...originalLocation, key: "second-location" },
    ],
  };
  const draft = { ...itemEditValues(baseline), name: "Updated drill" };

  assert.equal(itemEditSchema(baseline.price, baseline).safeParse(draft).success, true);
  assert.deepEqual(buildItemChanges(draft, baseline), {
    name: "Updated drill",
  });

  const newLocation = {
    locationId: undefined,
    warehouseId: "1",
    shelfRow: "B",
    shelfBay: "02",
    shelfLocation: "03",
    quantity: "1",
  };
  assert.equal(
    itemEditSchema(baseline.price, baseline)
      .safeParse({
        ...itemEditValues(baseline),
        locations: [
          ...itemEditValues(baseline).locations,
          newLocation,
          newLocation,
        ],
      })
      .success,
    false,
  );
});

test("normalized equivalent text and decimal drafts produce no patch", () => {
  const baseline = {
    ...fixtureItems[0],
    name: "  Drill  ",
    barcode: " 00123 ",
    price: "149.0",
  };
  const draft = {
    ...itemEditValues(baseline),
    name: "Drill",
    barcode: "00123",
    price: "+00149.00",
  };
  assert.deepEqual(buildItemPatch(draft, baseline), {});
});

test("clearing optionals sends null while zero remains numeric zero", () => {
  const baseline = fixtureItems[0];
  const draft = {
    ...itemEditValues(baseline),
    barcode: "  ",
    serialNumber: "",
    unit: "",
    price: "-0.00",
  };
  assert.deepEqual(buildItemPatch(draft, baseline), {
    barcode: null,
    serialNumber: null,
    unit: null,
    price: 0,
  });
  assert.deepEqual(buildItemChanges(draft, baseline), {
    barcode: null,
    serialNumber: null,
    unit: null,
    price: "0",
  });
  assert.deepEqual(
    buildItemPatch({ ...itemEditValues(baseline), price: "" }, baseline),
    { price: null },
  );
  assert.deepEqual(
    buildItemPatch(itemEditValues(fixtureItems[2]), fixtureItems[2]),
    {},
  );
});

test("new identifiers remain text and duplicate barcodes/serials are allowed", () => {
  const baseline = {
    ...fixtureItems[2],
    manufacturerId: "1",
    deviceTypeId: "2",
  };
  assert.deepEqual(
    buildItemPatch(
      {
        ...itemEditValues(baseline),
        barcode: " 00123456789 ",
        serialNumber: " SN123456 ",
      },
      baseline,
    ),
    {
      barcode: "00123456789",
      serialNumber: "SN123456",
    },
  );
});

test("raw schema preserves drafts and reports errors at the registered scalar paths", () => {
  const draft = { ...itemEditValues(fixtureItems[0]), name: "  ", price: "-" };
  const result = itemEditSchema().safeParse(draft);
  assert.equal(result.success, false);
  if (!result.success)
    assert.deepEqual(
      result.error.issues.map((issue) => issue.path),
      [["name"], ["price"]],
    );
  const raw = { ...draft, name: "  Name  ", price: "2." };
  assert.deepEqual(itemEditSchema().parse(raw), raw);
  assert.equal(itemEditSchema().safeParse({ ...raw, locations: [] }).success, true);
  assert.equal(
    itemEditSchema().safeParse({ ...raw, nicknames: [{ value: 3 }] }).success,
    false,
  );
});

test("signed decimals, leading dots and trailing dots normalize without imposed scale", () => {
  for (const [input, expected] of [
    ["-.0", "0"],
    ["-.50", "-0.5"],
    ["2.", "2"],
    ["+002.500", "2.5"],
    ["0.0000001", "0.0000001"],
    ["1000000000000000000000", "1000000000000000000000"],
  ]) {
    assert.equal(decimalTextSchema.parse(input).text, expected);
  }
  for (const input of [
    "",
    "-",
    "1,2",
    "1e3",
    "NaN",
    "Infinity",
    "1 000",
    "1.2.3",
  ]) {
    assert.equal(decimalTextSchema.safeParse(input).success, false, input);
  }
});

test("numeric JSON boundary rejects rounding, overflow and underflow", () => {
  for (const input of [
    "9007199254740993",
    "0.0001234567890123456789",
    "9".repeat(400),
    `0.${"0".repeat(400)}1`,
  ]) {
    assert.equal(decimalTextSchema.safeParse(input).success, false, input);
  }
});

test("a precise existing price remains untouched when editing another field", () => {
  const baseline = fixtureItems[1];
  const draft = { ...itemEditValues(baseline), name: "New name" };
  assert.equal(itemEditSchema(baseline.price).safeParse(draft).success, true);
  assert.deepEqual(buildItemPatch(draft, baseline), { name: "New name" });
  assert.deepEqual(
    buildItemPatch({ ...draft, price: `${baseline.price}0` }, baseline),
    { name: "New name" },
  );
  assert.equal(
    canonicalDecimalTextSchema.parse(baseline.price),
    baseline.price,
  );
  assert.throws(() =>
    buildItemPatch({ ...draft, price: "0.0001234567890123456788" }, baseline),
  );
});
