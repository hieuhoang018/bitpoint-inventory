import type { ReactNode } from "react";
import { afterEach, describe, expect, it } from "vitest";
import { act, cleanup, renderHook } from "@testing-library/react";
import { MemoryRouter, useLocation, useNavigate } from "react-router";
import { useInventoryQueryState } from "../../src/features/inventory/hooks/useInventoryQueryState";
import { defaultInventoryQuery } from "../../src/app/routing/navigation.contract";

afterEach(cleanup);

function setup(entry: string, fixedWarehouseId?: string) {
  return renderHook(
    () => ({
      query: useInventoryQueryState(fixedWarehouseId),
      location: useLocation(),
      navigate: useNavigate(),
    }),
    {
      wrapper: ({ children }: { children: ReactNode }) => (
        <MemoryRouter initialEntries={[entry]}>{children}</MemoryRouter>
      ),
    },
  );
}

describe("inventory URL state", () => {
  it("normalizes invalid enums/IDs by replacing, while retaining unknown exact labels and unrelated parameters", () => {
    const { result } = setup(
      "/items?warehouseId=bad&shelfRow=+A+&shelfBay=03&shelfLocation=&sort=bad&searchMode=bad&view=bad&tag=a&tag=b",
    );
    expect(result.current.query).toMatchObject({
      ...defaultInventoryQuery,
      shelfRow: " A ",
      shelfBay: "03",
      shelfLocation: "",
    });
    const params = new URLSearchParams(result.current.location.search);
    expect(params.has("warehouseId")).toBe(false);
    expect(params.getAll("tag")).toEqual(["a", "b"]);
    expect(params.get("view")).toBe("list");
    const key = result.current.location.key;
    act(() => {
      void result.current.navigate(-1);
    });
    expect(result.current.location.key).toBe(key);
  });

  it("keeps valid missing references and standalone shelf predicates", () => {
    const { result } = setup(
      "/items?warehouseId=9007199254740993&shelfLocation=missing",
    );
    expect(result.current.query.warehouseId).toBe("9007199254740993");
    expect(result.current.query.shelfLocation).toBe("missing");
    act(() => result.current.query.update({ warehouseId: null }));
    expect(result.current.query.shelfLocation).toBe("missing");
  });

  it("pushes explicit updates, restores Back/Forward, and avoids duplicate entries", () => {
    const { result } = setup("/items?view=grid&custom=keep");
    act(() => result.current.query.update({ shelfBay: "03" }));
    const selectedKey = result.current.location.key;
    act(() => result.current.query.update({ shelfBay: "03" }));
    expect(result.current.location.key).toBe(selectedKey);
    expect(
      new URLSearchParams(result.current.location.search).get("custom"),
    ).toBe("keep");
    act(() => {
      void result.current.navigate(-1);
    });
    expect(result.current.query.shelfBay).toBe(null);
    act(() => {
      void result.current.navigate(1);
    });
    expect(result.current.query.shelfBay).toBe("03");
    expect(result.current.query.view).toBe("grid");
  });

  it("fixes scope to the warehouse route and removes contradictory query IDs", () => {
    const { result } = setup(
      "/warehouses/1?warehouseId=2&shelfRow=B&view=grid",
      "1",
    );
    expect(result.current.query.warehouseId).toBe("1");
    expect(result.current.query.shelfRow).toBe("B");
    expect(
      new URLSearchParams(result.current.location.search).has("warehouseId"),
    ).toBe(false);
    act(() =>
      result.current.query.update({ warehouseId: "2", shelfRow: null }),
    );
    expect(result.current.query.warehouseId).toBe("1");
    expect(result.current.query.view).toBe("grid");
  });
});
