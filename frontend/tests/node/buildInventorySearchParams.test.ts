import assert from "node:assert/strict";
import { test } from "node:test";
import { defaultInventoryQuery } from "../../src/app/routing/navigation.contract.ts";
import { parseInventoryQuery } from "../../src/app/routing/inventoryQuery.ts";
import { buildInventorySearchParams } from "../../src/features/inventory/hooks/buildInventorySearchParams.ts";

test("default query is empty and every exact filter round-trips without parents", () => {
  assert.equal(
    buildInventorySearchParams(defaultInventoryQuery).toString(),
    "",
  );
  for (const value of ["03", "3", " A ", "", "A & B/é+%", "bin|left"]) {
    const state = {
      ...defaultInventoryQuery,
      shelfRow: value,
      shelfBay: value,
      shelfLocation: value,
    };
    assert.deepEqual(
      parseInventoryQuery(buildInventorySearchParams(state)),
      state,
    );
  }
});

test("serialization preserves unrelated repeated parameters and explicit display choices", () => {
  const base = new URLSearchParams(
    "tag=a&tag=b&view=grid&warehouseId=2&shelfBay=3",
  );
  const state = {
    ...defaultInventoryQuery,
    q: "00123",
    searchMode: "barcode" as const,
    sort: "name-desc" as const,
    warehouseId: "9007199254740993",
    shelfRow: "A",
    shelfBay: "03",
    shelfLocation: "02",
    view: "grid" as const,
  };
  const result = buildInventorySearchParams(state, base);
  assert.deepEqual(parseInventoryQuery(result), state);
  assert.deepEqual(result.getAll("tag"), ["a", "b"]);
  assert.equal(base.get("warehouseId"), "2");
  assert.equal(
    buildInventorySearchParams(
      defaultInventoryQuery,
      new URLSearchParams("view=list"),
    ).get("view"),
    "list",
  );
});

test("cleared criteria remove old owned parameters while retaining unrelated state", () => {
  const result = buildInventorySearchParams(
    defaultInventoryQuery,
    new URLSearchParams(
      "q=old&searchMode=barcode&warehouseId=999&shelfRow=A&shelfBay=03&shelfLocation=02&sort=name-desc&custom=keep",
    ),
  );
  assert.equal(result.toString(), "custom=keep");
});

test("query parsing validates enums and IDs without numeric coercion or shelf trimming", () => {
  for (const id of ["banana", "01", "-1", "1.5", " 1 "]) {
    assert.equal(
      parseInventoryQuery(new URLSearchParams({ warehouseId: id })).warehouseId,
      null,
    );
  }
  const state = parseInventoryQuery(
    new URLSearchParams(
      "warehouseId=999&shelfRow=+A+&shelfBay=03&searchMode=bad&view=bad&sort=bad",
    ),
  );
  assert.equal(state.warehouseId, "999");
  assert.equal(state.shelfRow, " A ");
  assert.equal(state.shelfBay, "03");
  assert.equal(state.searchMode, "all");
  assert.equal(state.view, "list");
  assert.equal(state.sort, "name-asc");
});
