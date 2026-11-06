import assert from "node:assert/strict";
import { test } from "node:test";
import type { SearchMode } from "../../src/app/routing/navigation.contract.ts";
import { parseInventoryQuery } from "../../src/app/routing/inventoryQuery.ts";
import { demoItems } from "../../src/demo/fixtures.ts";
import { createDemoInventory } from "../../src/demo/lib/createDemoInventory.ts";
import { updateItem } from "../../src/demo/lib/updateItem.ts";
import { deleteItem } from "../../src/demo/lib/deleteItem.ts";
import { selectItemsBySearch } from "../../src/features/inventory/lib/selectItemsBySearch.ts";
import type { ItemView } from "../../src/shared/model/views.ts";

const modes: readonly SearchMode[] = [
  "all",
  "name",
  "nickname",
  "barcode",
  "serial",
];

function searchIds(
  q: string,
  searchMode: SearchMode = "all",
  items: readonly ItemView[] = demoItems,
): string[] {
  return selectItemsBySearch(items, { q, searchMode }).map((item) => item.id);
}

function freeze<T>(value: T): T {
  if (value && typeof value === "object") {
    Object.freeze(value);
    Object.values(value).forEach(freeze);
  }
  return value;
}

test("all five modes use case-insensitive literal substrings and trim query edges", () => {
  const cases: readonly [SearchMode, string, readonly string[]][] = [
    ["all", "  sN123 \t", ["123"]],
    ["name", "  LeSs dRi  ", ["123"]],
    ["nickname", "  POWER DRI\n", ["123"]],
    ["barcode", "  001234  ", ["123", "124"]],
    ["serial", "  n12345  ", ["123"]],
  ];
  for (const [mode, q, expected] of cases) {
    assert.deepEqual(searchIds(q, mode), expected, mode);
  }
});

test("field modes stay isolated and all mode searches the union including serials", () => {
  const base = demoItems[2];
  const items: readonly ItemView[] = [
    { ...base, id: "1", name: "Needle holder" },
    { ...base, id: "2", nicknames: ["Alias", "Needle tool"] },
    { ...base, id: "3", barcode: "00NEEDLE42" },
    { ...base, id: "4", serialNumber: "SN-NEEDLE-01" },
  ];
  assert.deepEqual(searchIds("needle", "all", items), ["1", "2", "3", "4"]);
  assert.deepEqual(searchIds("needle", "name", items), ["1"]);
  assert.deepEqual(searchIds("needle", "nickname", items), ["2"]);
  assert.deepEqual(searchIds("needle", "barcode", items), ["3"]);
  assert.deepEqual(searchIds("needle", "serial", items), ["4"]);
});

test("blank queries return the complete collection in every mode, including locationless items", () => {
  for (const searchMode of modes) {
    for (const q of ["", " \t\r\n "]) {
      assert.equal(
        selectItemsBySearch(demoItems, { q, searchMode }),
        demoItems,
      );
    }
    assert.deepEqual(searchIds("unmatched query", searchMode), []);
    assert.deepEqual(searchIds("drill", searchMode, []), []);
    assert.deepEqual(searchIds("", searchMode, []), []);
  }
});

test("multiple matching fields, nicknames and locations keep an item once with every location", () => {
  const items: readonly ItemView[] = [
    { ...demoItems[0], barcode: "DRILL-001", serialNumber: "DRILL-002" },
  ];
  for (const searchMode of ["all", "nickname"] as const) {
    const result = selectItemsBySearch(items, { q: "drill", searchMode });
    assert.equal(result.length, 1);
    assert.equal(result[0], items[0]);
    assert.equal(result[0].locations, items[0].locations);
    assert.equal(result[0].locations.length, 3);
  }
});

test("duplicate barcodes remain separate item matches and leading zeros remain significant", () => {
  assert.deepEqual(searchIds("00123456789", "barcode"), ["123", "124"]);
  assert.deepEqual(searchIds("00123456789", "all"), ["123", "124"]);
  const items: readonly ItemView[] = [
    { ...demoItems[2], id: "1", barcode: "00123", serialNumber: "00042" },
    { ...demoItems[2], id: "2", barcode: "123", serialNumber: "42" },
  ];
  assert.deepEqual(searchIds("00123", "barcode", items), ["1"]);
  assert.deepEqual(searchIds("00042", "serial", items), ["1"]);
  // Identifier modes are also substring searches, not exact scanner matching.
  assert.deepEqual(searchIds("123", "barcode", items), ["1", "2"]);
  assert.deepEqual(searchIds("42", "serial", items), ["1", "2"]);
});

test("null metadata and empty nicknames do not match text and never hide a matching name", () => {
  const items = [demoItems[2]];
  for (const mode of modes) {
    assert.deepEqual(searchIds("null", mode, items), []);
    assert.deepEqual(searchIds("undefined", mode, items), []);
  }
  assert.deepEqual(searchIds("service", "all", items), ["9007199254740993"]);
  assert.deepEqual(searchIds("service", "nickname", items), []);
  assert.deepEqual(searchIds("service", "barcode", items), []);
  assert.deepEqual(searchIds("service", "serial", items), []);
  assert.deepEqual(searchIds("fasteners"), ["126"]); // Unknown warehouse is retained.
});

test("all fields excludes IDs, prices, units, photograph paths and storage metadata", () => {
  for (const q of [
    "9007199254740993",
    "149.9",
    "pieces",
    "/images/123.jpg",
    "999",
    "Main Warehouse",
    "A|B",
    "rack-west",
    "bin|left",
    "2.500",
  ]) {
    assert.deepEqual(searchIds(q), [], q);
  }
});

test("URL-decoded queries keep punctuation literal, including plus signs and percent escapes", () => {
  const identifier = "00A+B & C/50%?#[x].*_%2B";
  const items: readonly ItemView[] = [
    { ...demoItems[2], id: "1", barcode: identifier },
    { ...demoItems[2], id: "2", barcode: "Plain adapter" },
  ];
  for (const q of [
    identifier,
    "+",
    "&",
    "/",
    "%",
    "?",
    "#",
    "[x]",
    ".*",
    "_",
    "%2B",
  ]) {
    const params = new URLSearchParams({ q, searchMode: "barcode" });
    const query = parseInventoryQuery(new URLSearchParams(params.toString()));
    assert.equal(query.q, q);
    assert.deepEqual(
      selectItemsBySearch(items, query).map((item) => item.id),
      ["1"],
      q,
    );
  }
  assert.deepEqual(searchIds("00A B", "barcode", items), []);
});

test("queries are whole substrings without tokenization, whitespace collapsing or cross-field matches", () => {
  const items: readonly ItemView[] = [
    { ...demoItems[2], name: "Red  tool", nicknames: ["Blue", "Green"] },
  ];
  assert.deepEqual(searchIds("red  tool", "all", items), ["9007199254740993"]);
  for (const q of [
    "red tool",
    "tool red",
    "tool blue",
    "blue green",
    "red green",
  ]) {
    assert.deepEqual(searchIds(q, "all", items), [], q);
  }
});

test("Unicode lowercase matching preserves accents and does not normalize Unicode forms", () => {
  const items: readonly ItemView[] = [{ ...demoItems[2], name: "Café ДРИЛЬ" }];
  for (const q of ["CAFÉ", "дриль"]) {
    assert.deepEqual(searchIds(q, "name", items), ["9007199254740993"]);
  }
  for (const q of ["cafe", "cafe\u0301"]) {
    assert.deepEqual(searchIds(q, "name", items), []);
  }
});

test("selection preserves input order, references and exact record values without mutation", () => {
  const items = freeze(
    structuredClone([demoItems[1], demoItems[0], demoItems[3]]),
  );
  const before = structuredClone(items);
  const query = freeze({
    q: "  00123456789  ",
    searchMode: "barcode" as const,
  });
  const result = selectItemsBySearch(items, query);
  assert.deepEqual(
    result.map((item) => item.id),
    ["124", "123"],
  );
  assert.equal(result[0], items[0]);
  assert.equal(result[1], items[1]);
  assert.equal(result[0].price, "0.0001234567890123456789");
  assert.deepEqual(
    result[1].locations.map((location) => location.shelfBay),
    ["03", "3", "rack-west"],
  );
  assert.deepEqual(items, before);
  assert.equal(query.q, "  00123456789  ");
  assert.deepEqual(selectItemsBySearch(items, query), result);
});

test("each call derives results from the supplied current snapshot after edits and deletion", () => {
  const initial = createDemoInventory();
  const edited = updateItem(initial, "123", {
    name: "Rotary driver",
    barcode: null,
  });
  const deleted = deleteItem(edited, "124");
  assert.deepEqual(searchIds("drill", "name", initial.items), ["123"]);
  assert.deepEqual(searchIds("drill", "name", edited.items), []);
  assert.deepEqual(searchIds("rotary", "name", edited.items), ["123"]);
  assert.deepEqual(searchIds("00123456789", "barcode", edited.items), ["124"]);
  assert.deepEqual(searchIds("00123456789", "barcode", deleted.items), []);
  assert.deepEqual(searchIds("00123456789", "barcode", initial.items), [
    "123",
    "124",
  ]);
});
