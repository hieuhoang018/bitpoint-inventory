import assert from "node:assert/strict";
import { test } from "node:test";

// BUILD INVENTORY SEARCH PARAMS
import { buildInventorySearchParams } from
  "../src/features/inventory/hooks/buildInventorySearchParams.ts";

test("omits default values", () => {
  const params = buildInventorySearchParams({
    q: "",
    warehouseId: null,
    shelfRow: null,
    searchMode: "all",
    sort: "name-asc",
  });

  assert.equal(params.toString(), "");
});

test("includes non-default values", () => {
  const params = buildInventorySearchParams({
    q: "Cable",
    warehouseId: "1",
    shelfRow: "A",
    searchMode: "name",
    sort: "name-desc",
  });

  assert.deepEqual(
    Object.fromEntries(params.entries()),
    {
        q: "Cable",
        warehouseId: "1",
        shelfRow: "A",
        searchMode: "name",
        sort: "name-desc",
    },
    );
});

test("does not include shelfRow without warehouseId", () => {
  const params = buildInventorySearchParams({
    q: "",
    warehouseId: null,
    shelfRow: "A",
    searchMode: "all",
    sort: "name-asc",
  });

  assert.equal(params.toString(), "");
});

// SEARCH FILTER SCHEMAS
import {
  SearchModeSchema,
  SortSchema,
  WarehouseIdSchema,
} from "../src/shared/utils/schemas/search-filter.schema.ts";

test("invalid search mode falls back to all", () => {
  assert.equal(
    SearchModeSchema.parse("banana"),
    "all",
  );
});

test("invalid sort falls back to name-asc", () => {
  assert.equal(
    SortSchema.parse("banana"),
    "name-asc",
  );
});

test("warehouse id must be numeric", () => {
  assert.equal(
    WarehouseIdSchema.safeParse("123").success,
    true,
  );

  assert.equal(
    WarehouseIdSchema.safeParse("abc").success,
    false,
  );
});