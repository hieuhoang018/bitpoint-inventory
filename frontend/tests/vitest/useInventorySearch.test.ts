import { createElement, type ReactNode } from "react";
import { afterEach, describe, expect, it } from "vitest";
import { act, cleanup, renderHook } from "@testing-library/react";
import { MemoryRouter, useLocation, useNavigate } from "react-router";
import { useInventorySearch } from "../../src/features/inventory/hooks/useInventorySearch";

afterEach(cleanup);
function setup(fixedWarehouseId?: string) {
  return renderHook(
    () => ({
      search: useInventorySearch(fixedWarehouseId),
      location: useLocation(),
      navigate: useNavigate(),
    }),
    {
      wrapper: ({ children }: { children: ReactNode }) =>
        createElement(
          MemoryRouter,
          {
            initialEntries: [
              "/items?q=00123&searchMode=barcode&warehouseId=1&shelfRow=A&shelfBay=03&shelfLocation=02&sort=name-desc&view=grid&custom=keep",
            ],
          },
          children,
        ),
    },
  );
}
describe("inventory search and cascade actions", () => {
  it("clears only descendants on warehouse, row and bay changes", () => {
    const { result } = setup();
    act(() => result.current.search.setShelfBay("3"));
    expect(result.current.search).toMatchObject({
      warehouseId: "1",
      shelfRow: "A",
      shelfBay: "3",
      shelfLocation: null,
    });
    act(() => result.current.search.setShelfLocation("2"));
    act(() => result.current.search.setShelfRow("B"));
    expect(result.current.search).toMatchObject({
      warehouseId: "1",
      shelfRow: "B",
      shelfBay: null,
      shelfLocation: null,
    });
    act(() => result.current.search.setWarehouseId("2"));
    expect(result.current.search).toMatchObject({
      warehouseId: "2",
      shelfRow: null,
      shelfBay: null,
      shelfLocation: null,
      query: "00123",
      mode: "barcode",
      sort: "name-desc",
    });
  });

  it("clear filters keeps search, mode, view, sort and unrelated URL state", () => {
    const { result } = setup();
    act(() => result.current.search.handleClearFilters());
    expect(result.current.search).toMatchObject({
      warehouseId: null,
      shelfRow: null,
      shelfBay: null,
      shelfLocation: null,
      query: "00123",
      mode: "barcode",
      sort: "name-desc",
    });
    const params = new URLSearchParams(result.current.location.search);
    expect(params.get("view")).toBe("grid");
    expect(params.get("custom")).toBe("keep");
    act(() => result.current.search.handleClearAll());
    expect(result.current.search).toMatchObject({
      query: "",
      keyword: "",
      mode: "all",
      sort: "name-desc",
    });
    expect(
      new URLSearchParams(result.current.location.search).get("view"),
    ).toBe("grid");
  });

  it("scoped resets clear search and shelf filters but retain fixed warehouse and preferences", () => {
    const { result } = setup("1");
    act(() => result.current.search.handleClearFilters());
    expect(result.current.search).toMatchObject({
      warehouseId: "1",
      shelfRow: null,
      shelfBay: null,
      shelfLocation: null,
      query: "",
      mode: "all",
      sort: "name-desc",
    });
    act(() => result.current.search.setWarehouseId("2"));
    expect(result.current.search.warehouseId).toBe("1");
    expect(
      new URLSearchParams(result.current.location.search).get("view"),
    ).toBe("grid");
  });

  it("search clear preserves locations and Enter commits text without numeric conversion", () => {
    const { result } = setup();
    act(() => result.current.search.setKeyword("00001"));
    expect(result.current.search.query).toBe("00123");
    act(() => result.current.search.handleCommit());
    expect(result.current.search.query).toBe("00001");
    act(() => result.current.search.handleClearInput());
    expect(result.current.search.keyword).toBe("");
    expect(result.current.search.query).toBe("00001");
    act(() => result.current.search.handleClearSearch());
    expect(result.current.search).toMatchObject({
      query: "",
      warehouseId: "1",
      shelfRow: "A",
      shelfBay: "03",
      shelfLocation: "02",
    });
    act(() => {
      void result.current.navigate(-1);
    });
    expect(result.current.search.keyword).toBe("00001");
  });
});
