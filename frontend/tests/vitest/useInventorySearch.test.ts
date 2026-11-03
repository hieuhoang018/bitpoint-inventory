import assert from "node:assert/strict";
import React from "react";
import { describe, it, vi, beforeEach } from "vitest";
import { act, renderHook } from "@testing-library/react";

import { useInventorySearch } from "../../src/features/inventory/hooks/useInventorySearch";
import * as QueryStateModule from "../../src/features/inventory/hooks/useInventoryQueryState";

const update = vi.fn();

// npx vitest run tests/useInventorySearch.test.tsx

beforeEach(() => {
  update.mockReset();

  vi.spyOn(
    QueryStateModule,
    "useInventoryQueryState",
  ).mockReturnValue({
    q: "Cable",
    warehouseId: "1",
    shelfRow: "A",
    searchMode: "all",
    sort: "name-asc",
    update,
  });
});

describe("useInventorySearch", () => {
  it("initializes keyword from query state", () => {
    const { result } = renderHook(() => useInventorySearch());

    assert.equal(result.current.keyword, "Cable");
    assert.equal(result.current.query, "Cable");
  });

  it("updates local keyword", () => {
    const { result } = renderHook(() => useInventorySearch());

    act(() => {
      result.current.setKeyword("Laptop");
    });

    assert.equal(result.current.keyword, "Laptop");
  });

  it("commits keyword to query state", () => {
    const { result } = renderHook(() => useInventorySearch());

    act(() => {
      result.current.setKeyword("Laptop");
    });

    act(() => {
      result.current.handleCommit();
    });

    assert.equal(update.mock.calls.length, 1);

    assert.deepEqual(
      update.mock.calls[0],
      [
        {
          q: "Laptop",
          searchMode: "all",
        },
        false,
      ],
    );
  });

  it("clears input only", () => {
    const { result } = renderHook(() => useInventorySearch());

    act(() => {
      result.current.setKeyword("Laptop");
    });

    act(() => {
      result.current.handleClearInput();
    });

    assert.equal(result.current.keyword, "");
    assert.equal(update.mock.calls.length, 0);
  });

  it("clears search", () => {
    const { result } = renderHook(() => useInventorySearch());

    act(() => {
      result.current.handleClearSearch();
    });

    assert.equal(result.current.keyword, "");

    assert.deepEqual(
      update.mock.calls[0],
      [
        { q: "" },
        false,
      ],
    );
  });

  it("clears filters", () => {
    const { result } = renderHook(() => useInventorySearch());

    act(() => {
      result.current.handleClearFilters();
    });

    assert.deepEqual(
      update.mock.calls[0],
      [
        {
          warehouseId: null,
          shelfRow: null,
          searchMode: "all",
          sort: "name-asc",
        },
        false,
      ],
    );
  });

  it("changes warehouse and clears shelf row", () => {
    const { result } = renderHook(() => useInventorySearch());

    act(() => {
      result.current.setWarehouseId("2");
    });

    assert.deepEqual(
      update.mock.calls[0],
      [
        {
          warehouseId: "2",
          shelfRow: null,
        },
      ],
    );
  });

  it("changes shelf row", () => {
    const { result } = renderHook(() => useInventorySearch());

    act(() => {
      result.current.setShelfRow("B");
    });

    assert.deepEqual(
      update.mock.calls[0],
      [
        {
          shelfRow: "B",
        },
      ],
    );
  });

  it("changes sort", () => {
    const { result } = renderHook(() => useInventorySearch());

    act(() => {
      result.current.setSort("name-desc");
    });

    assert.deepEqual(
      update.mock.calls[0],
      [
        {
          sort: "name-desc",
        },
      ],
    );
  });

  it("changes search mode", () => {
    const { result } = renderHook(() => useInventorySearch());

    act(() => {
      result.current.setMode("name");
    });

    assert.deepEqual(
      update.mock.calls[0],
      [
        {
          q: "Cable",
          searchMode: "name",
        },
        false,
      ],
    );
  });
});