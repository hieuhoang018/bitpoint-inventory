import assert from "node:assert/strict";
import { test } from "node:test";
import {
  createItemFormSchema,
  buildItemCreatePayload,
  emptyLocation,
  type ItemFormDraft,
} from "../../src/features/inventory/lib/itemCreateForm.ts";
import { itemCreateSchema } from "../../src/shared/utils/schemas/item.schema.ts";

const schema = createItemFormSchema(new Set(["1", "2", "9007199254740993"]));
const draft: ItemFormDraft = {
  name: "  New item  ",
  barcode: "001234",
  price: "0.0001234567890123456789",
  serialNumber: "",
  manufacturerId: "",
  deviceTypeId: "",
  unit: "kg",
  nicknames: [{ value: "Cable, copper" }, { value: "" }, { value: " cable " }],
  locations: [
    {
      warehouseId: "1",
      shelfRow: " A ",
      shelfBay: "03",
      shelfLocation: "02",
      quantity: "0",
    },
    {
      warehouseId: "1",
      shelfRow: "A",
      shelfBay: "3",
      shelfLocation: "2",
      quantity: "-.50",
    },
    {
      warehouseId: "9007199254740993",
      shelfRow: "rack-west",
      shelfBay: "BIN",
      shelfLocation: "upper",
      quantity: "",
    },
  ],
};

test("item form produces domain values without losing text, precision, null or zero", () => {
  const item = schema.parse(draft);
  assert.equal(item.name, "New item");
  assert.equal(item.barcode, "001234");
  assert.equal(item.price, "0.0001234567890123456789");
  assert.equal(item.serialNumber, null);
  assert.deepEqual(item.nicknames, ["Cable, copper", "cable"]);
  assert.deepEqual(
    item.locations.map((location) => location.quantity),
    ["0", "-0.5", null],
  );
  assert.deepEqual(
    item.locations.map((location) => location.shelfBay),
    ["03", "3", "BIN"],
  );
  assert.equal(item.locations[2].warehouseId, "9007199254740993");
  assert.ok(item.locations.every((location) => !("id" in location)));
  assert.deepEqual(emptyLocation(), {
    warehouseId: "",
    shelfRow: "",
    shelfBay: "",
    shelfLocation: "",
    quantity: "",
  });
});

test("required, decimal, duplicate and missing-reference issues identify registered fields", () => {
  const cases: [Partial<ItemFormDraft>, string][] = [
    [{ name: " " }, "name"],
    [{ price: "1,2" }, "price"],
    [{ price: "1e3" }, "price"],
    [
      { nicknames: [{ value: " cable " }, { value: "cable" }] },
      "nicknames.1.value",
    ],
    [{ locations: [emptyLocation()] }, "locations.0.warehouseId"],
    ...(["shelfRow", "shelfBay", "shelfLocation"] as const).map(
      (field): [Partial<ItemFormDraft>, string] => [
        { locations: [{ ...draft.locations[0], [field]: " " }] },
        `locations.0.${field}`,
      ],
    ),
    [
      { locations: [{ ...draft.locations[0], warehouseId: "999" }] },
      "locations.0.warehouseId",
    ],
    [
      {
        locations: [
          draft.locations[0],
          { ...draft.locations[0], quantity: "5" },
        ],
      },
      "locations.1.shelfLocation",
    ],
    [
      { locations: [{ ...draft.locations[0], quantity: "-" }] },
      "locations.0.quantity",
    ],
  ];
  for (const [changes, path] of cases) {
    const parsed = schema.safeParse({ ...draft, ...changes });
    assert.equal(parsed.success, false, path);
    if (!parsed.success)
      assert.ok(
        parsed.error.issues.some((issue) => issue.path.join(".") === path),
        path,
      );
  }
  assert.equal(
    schema.safeParse({
      ...draft,
      nicknames: [{ value: "Cable" }, { value: "cable" }],
    }).success,
    true,
  );
});

test("the create form retains precise quantities while numeric serialization rejects rounding", () => {
  const precise = {
    ...draft,
    locations: [{ ...draft.locations[0], quantity: "0.1234567890123456789" }],
  };
  assert.equal(
    schema.parse(precise).locations[0].quantity,
    "0.1234567890123456789",
  );
  const wire = itemCreateSchema.safeParse({
    ...precise,
    nicknames: precise.nicknames.map((entry) => entry.value),
  });
  assert.equal(wire.success, false);
  if (!wire.success)
    assert.deepEqual(
      wire.error.issues.map((issue) => issue.path.join(".")),
      ["price", "locations.0.quantity"],
    );

  const safe = itemCreateSchema.parse({
    ...precise,
    price: "0",
    nicknames: [],
    locations: [{ ...precise.locations[0], quantity: "-.50" }],
  });
  assert.equal(safe.price, 0);
  assert.equal(safe.locations[0].quantity, -0.5);
});

test("a name-only draft needs no warehouses and produces a valid create payload", () => {
  const item = createItemFormSchema(new Set()).parse({
    name: "  New item  ",
    barcode: "",
    price: "",
    serialNumber: " ",
    manufacturerId: "",
    deviceTypeId: "",
    unit: "",
    nicknames: [{ value: "" }],
    locations: [],
  });
  assert.deepEqual(buildItemCreatePayload(item), {
    name: "New item",
    nicknames: [],
    locations: [],
  });
});

test("serial numbers require manufacturerId and device type at their field paths", () => {
  for (const [manufacturerId, deviceTypeId, expected] of [
    ["", " ", ["manufacturerId", "deviceTypeId"]],
    ["1", "", ["deviceTypeId"]],
    ["", "2", ["manufacturerId"]],
  ] as const) {
    const result = schema.safeParse({
      ...draft,
      serialNumber: " SN-001 ",
      manufacturerId,
      deviceTypeId,
      locations: [],
    });
    assert.equal(result.success, false);
    if (!result.success) {
      assert.deepEqual(
        result.error.issues.map((issue) => issue.path.join(".")),
        expected,
      );
    }
  }
});

test("copy counts accept whole numbers from 1 to 100 and default to one", () => {
  const base = { ...draft, locations: [], price: "" };
  assert.equal(schema.parse(base).copies, 1);
  for (const copies of [1, 2, 100]) {
    const payload = buildItemCreatePayload(schema.parse({ ...base, copies }));
    assert.equal(payload.copies ?? 1, copies);
  }
  for (const copies of [NaN, 0, -1, 1.5, 101]) {
    const result = schema.safeParse({ ...base, copies });
    assert.equal(result.success, false);
    if (!result.success)
      assert.deepEqual(result.error.issues[0].path, ["copies"]);
  }
});

test("multiple copies allow blank or unit quantities and reject serial numbers", () => {
  const base = { ...draft, price: "", copies: 3 };
  const locations = [
    { ...draft.locations[0], quantity: "1.00" },
    { ...draft.locations[1], quantity: "" },
  ];
  const payload = buildItemCreatePayload(schema.parse({ ...base, locations }));
  assert.equal(payload.locations[0].quantity, 1);
  assert.ok(!("quantity" in payload.locations[1]));
  for (const quantity of ["0", "-1", "0.5", "2"]) {
    const result = schema.safeParse({
      ...base,
      serialNumber: "SN-1",
      locations: [locations[0], { ...locations[1], quantity }],
    });
    assert.equal(result.success, false);
    if (!result.success)
      assert.deepEqual(
        result.error.issues.map((issue) => issue.path),
        [["serialNumber"], ["locations", 1, "quantity"]],
      );
  }
});

test("create payload uses numeric warehouse IDs and retains shelf labels, zeros and serial metadata", () => {
  const values = schema.parse({
    ...draft,
    price: "0",
    serialNumber: " SN-001 ",
    manufacturerId: " 1 ",
    deviceTypeId: " 2 ",
    locations: [draft.locations[0]],
  });
  const payload = JSON.parse(JSON.stringify(buildItemCreatePayload(values)));
  assert.deepEqual(payload, {
    name: "New item",
    barcode: "001234",
    price: 0,
    serialNumber: "SN-001",
    manufacturerId: 1,
    deviceTypeId: 2,
    unit: "kg",
    nicknames: ["Cable, copper", "cable"],
    locations: [
      {
        warehouseId: 1,
        shelfRow: "A",
        shelfBay: "03",
        shelfLocation: "02",
        quantity: 0,
      },
    ],
  });
});

test("numeric payload rejects invalid or unsafe warehouse IDs without rounding", () => {
  for (const warehouseId of ["not-a-number", "1.5", "9007199254740993"]) {
    const result = itemCreateSchema.safeParse({
      ...draft,
      price: "",
      nicknames: [],
      locations: [{ ...draft.locations[0], warehouseId }],
    });
    assert.equal(result.success, false);
    if (!result.success) {
      assert.deepEqual(
        result.error.issues.map((issue) => issue.path.join(".")),
        ["locations.0.warehouseId"],
      );
    }
  }
});

test("serialized item drafts identify multiple locations before submission", () => {
  const result = schema.safeParse({
    ...draft,
    serialNumber: "SN-1",
    manufacturerId: "1",
    deviceTypeId: "2",
    locations: draft.locations.slice(0, 2),
  });
  assert.equal(result.success, false);
  if (!result.success)
    assert.ok(
      result.error.issues.some((issue) => issue.path.join(".") === "locations"),
    );
});
