import type { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, renderHook } from "@testing-library/react";
import { MemoryRouter, useLocation, useNavigate } from "react-router";
import { useInventorySearch } from "../../src/features/inventory/hooks/useInventorySearch";

beforeEach(() => vi.useFakeTimers());
afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

function setup(entries = ["/items"]) {
  return renderHook(
    () => ({
      search: useInventorySearch(undefined, true),
      location: useLocation(),
      navigate: useNavigate(),
    }),
    {
      wrapper: ({ children }: { children: ReactNode }) => (
        <MemoryRouter
          initialEntries={entries}
          initialIndex={entries.length - 1}
        >
          {children}
        </MemoryRouter>
      ),
    },
  );
}

describe("live search commit lifecycle", () => {
  it("updates the URL while typing but waits 300 ms after the last change to commit", () => {
    const { result } = setup();
    act(() => result.current.search.setKeyword("00"));
    expect(result.current.location.search).toBe("?q=00");
    expect(result.current.search).toMatchObject({
      keyword: "00",
      committedQuery: "",
      isSearchPending: true,
    });
    act(() => vi.advanceTimersByTime(299));
    expect(result.current.search.committedQuery).toBe("");
    act(() => result.current.search.setKeyword("00123"));
    act(() => vi.advanceTimersByTime(299));
    expect(result.current.search.committedQuery).toBe("");
    act(() => vi.advanceTimersByTime(1));
    expect(result.current.search).toMatchObject({
      committedQuery: "00123",
      isSearchPending: false,
    });
  });

  it("debounces query/mode together and Enter cancels the pending timer", () => {
    const { result } = setup();
    act(() => result.current.search.setKeyword(" 00123 "));
    act(() => result.current.search.setMode("barcode"));
    act(() => vi.advanceTimersByTime(100));
    expect(result.current.search.committedQuery).toBe("");
    act(() => result.current.search.handleCommit());
    expect(result.current.search).toMatchObject({
      committedQuery: "00123",
      committedMode: "barcode",
      isSearchPending: false,
    });
    expect(vi.getTimerCount()).toBe(0);
    act(() => vi.advanceTimersByTime(300));
    expect(result.current.search.committedMode).toBe("barcode");
    act(() => result.current.search.setMode("serial"));
    expect(result.current.search.committedMode).toBe("barcode");
    act(() => vi.advanceTimersByTime(300));
    expect(result.current.search.committedMode).toBe("serial");
  });

  it("replaces typing history and immediately restores saved keys on Back/Forward", async () => {
    const { result } = setup([
      "/items?q=old&searchMode=serial",
      "/items?q=new&warehouseId=17",
    ]);
    act(() => result.current.search.setKeyword("latest"));
    expect(result.current.location.search).toContain("warehouseId=17");
    await act(async () => {
      await result.current.navigate(-1);
    });
    expect(result.current.search).toMatchObject({
      keyword: "old",
      mode: "serial",
      committedQuery: "old",
      committedMode: "serial",
      isSearchPending: false,
    });
    await act(async () => {
      await result.current.navigate(1);
    });
    expect(result.current.search).toMatchObject({
      keyword: "latest",
      committedQuery: "latest",
      warehouseId: "17",
      isSearchPending: false,
    });
    expect(vi.getTimerCount()).toBe(0);
  });

  it("clears immediately to the collection key while retaining mode and location filters", () => {
    const { result, unmount } = setup([
      "/items?q=00123&searchMode=barcode&warehouseId=17",
    ]);
    act(() => result.current.search.setKeyword("changed"));
    act(() => result.current.search.handleClearInput());
    expect(result.current.search).toMatchObject({
      keyword: "",
      committedQuery: "",
      committedMode: "all",
      mode: "barcode",
      warehouseId: "17",
      isSearchPending: false,
    });
    expect(vi.getTimerCount()).toBe(0);
    act(() => result.current.search.setKeyword("pending"));
    unmount();
    expect(vi.getTimerCount()).toBe(0);
  });
});
