import assert from "node:assert/strict";
import React from "react";
import { describe, it } from "vitest";
import { renderHook } from "@testing-library/react";
import { MemoryRouter } from "react-router";

import { useInventoryQueryState } from
  "../../src/features/inventory/hooks/useInventoryQueryState";

// npx vitest tests/useInventoryQueryState.test.tsx

function createWrapper(initialEntry: string) {
  return function Wrapper({
    children,
  }: {
    children: React.ReactNode;
  }) {
    return (
      <MemoryRouter initialEntries={[initialEntry]}>
        {children}
      </MemoryRouter>
    );
  };
}

describe("useInventoryQueryState", () => {
  it("reads defaults from an empty URL", () => {
    const { result } = renderHook(
      () => useInventoryQueryState(),
      {
        wrapper: createWrapper("/items"),
      },
    );

    assert.equal(result.current.q, "");
    assert.equal(result.current.warehouseId, null);
    assert.equal(result.current.shelfRow, null);
    assert.equal(result.current.searchMode, "all");
    assert.equal(result.current.sort, "name-asc");
  });

  it("reads valid query parameters", () => {
    const { result } = renderHook(
      () => useInventoryQueryState(),
      {
        wrapper: createWrapper(
          "/items?q=Cable&warehouseId=1&shelfRow=A&searchMode=name&sort=name-desc",
        ),
      },
    );

    assert.equal(result.current.q, "Cable");
    assert.equal(result.current.warehouseId, "1");
    assert.equal(result.current.shelfRow, "A");
    assert.equal(result.current.searchMode, "name");
    assert.equal(result.current.sort, "name-desc");
  });

  it("normalizes invalid warehouseId to null", () => {
    const { result } = renderHook(
      () => useInventoryQueryState(),
      {
        wrapper: createWrapper(
          "/items?warehouseId=banana",
        ),
      },
    );

    assert.equal(result.current.warehouseId, null);
  });

  it("normalizes invalid shelfRow to null", () => {
    const { result } = renderHook(
      () => useInventoryQueryState(),
      {
        wrapper: createWrapper(
          "/items?shelfRow=banana",
        ),
      },
    );

    assert.equal(result.current.shelfRow, null);
  });

  it("falls back to default searchMode", () => {
    const { result } = renderHook(
      () => useInventoryQueryState(),
      {
        wrapper: createWrapper(
          "/items?searchMode=banana",
        ),
      },
    );

    assert.equal(result.current.searchMode, "all");
  });

  it("falls back to default sort", () => {
    const { result } = renderHook(
      () => useInventoryQueryState(),
      {
        wrapper: createWrapper(
          "/items?sort=banana",
        ),
      },
    );

    assert.equal(result.current.sort, "name-asc");
  });

  it("ignores shelfRow when warehouseId is missing", () => {
    const { result } = renderHook(
      () => useInventoryQueryState(),
      {
        wrapper: createWrapper(
          "/items?shelfRow=A",
        ),
      },
    );

    assert.equal(result.current.warehouseId, null);
    assert.equal(result.current.shelfRow, null);
  });
});