import { queryWrapper, installFixtureAdapter } from "../fixtures/apiAdapter";
import { StrictMode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  act,
  cleanup,
  fireEvent,
  render,
  renderHook,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { createMemoryRouter, RouterProvider } from "react-router";
import { LiveApp } from "../../src/app/LiveApp";
import App from "../../src/app/App";
import { DemoInventoryProvider } from "../../src/demo/DemoInventoryProvider";
import { useCollection } from "../../src/shared/api/useCollection";
import { liveItem, liveWarehouse } from "../fixtures/liveInventory";

function deferredResponse() {
  let resolve!: (response: Response) => void;
  const promise = new Promise<Response>((done) => {
    resolve = done;
  });
  return { promise, resolve };
}

function mountLive(entry = "/") {
  const router = createMemoryRouter([{ path: "*", element: <LiveApp /> }], {
    initialEntries: [entry],
  });
  render(<RouterProvider router={router} />, { wrapper: queryWrapper() });
  return router;
}

let restoreAdapter: () => void;
beforeEach(() => {
  restoreAdapter = installFixtureAdapter();
  vi.spyOn(window, "scrollTo").mockImplementation(() => {});
});

afterEach(() => {
  restoreAdapter();
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe("API-01 live collections", () => {
  it.each([
    { failed: "items", successful: "warehouses" },
    { failed: "warehouses", successful: "items" },
  ])(
    "loads and retries $failed independently",
    async ({ failed, successful }) => {
      const itemResponse = deferredResponse();
      const warehouseResponse = deferredResponse();
      const requests = { items: itemResponse, warehouses: warehouseResponse };
      const fetchMock = vi.fn((url: string) =>
        url === "/api/items" ? itemResponse.promise : warehouseResponse.promise,
      );
      vi.stubGlobal("fetch", fetchMock);
      const router = mountLive();

      expect(screen.getByText("Loading items")).toBeTruthy();
      expect(screen.getByText("Loading warehouses")).toBeTruthy();
      expect(fetchMock.mock.calls.map(([url]) => url)).toEqual([
        "/api/items",
        "/api/warehouses",
      ]);
      await act(async () => {
        requests[successful].resolve(
          Response.json(successful === "items" ? [liveItem] : [liveWarehouse]),
        );
        requests[failed].resolve(
          new Response("private server error", { status: 503 }),
        );
      });
      const failedLabel = failed === "items" ? "Items" : "Warehouses";
      const expectSuccessful = () => {
        if (successful === "items")
          expect(screen.getByText(liveItem.name)).toBeTruthy();
        else
          expect(
            screen.getByText("Warehouses", { selector: "dt" })
              .nextElementSibling?.textContent,
          ).toBe("1");
      };
      await waitFor(expectSuccessful);
      await screen.findByText(`Unable to load ${failed}`);
      expect(screen.queryByText("private server error")).toBeNull();
      expect(screen.queryByText("Cordless Drill")).toBeNull();

      const retryResponse = deferredResponse();
      fetchMock.mockReturnValueOnce(retryResponse.promise);
      fireEvent.click(
        within(
          screen.getByRole("region", { name: `${failedLabel} data` }),
        ).getByRole("button", { name: "Retry" }),
      );
      await screen.findByText(`Loading ${failed}`);
      expectSuccessful();
      await act(async () => retryResponse.resolve(Response.json([])));
      if (failed === "items")
        expect(screen.getByText("No items yet")).toBeTruthy();
      else
        await waitFor(() =>
          expect(
            screen.getByText("Warehouses", { selector: "dt" })
              .nextElementSibling?.textContent,
          ).toBe("0"),
        );
      expect(fetchMock.mock.calls.map(([url]) => url)).toEqual([
        "/api/items",
        "/api/warehouses",
        `/api/${failed}`,
      ]);

      // The owner stays mounted across collection navigation.
      await act(async () => router.navigate("/warehouses"));
      if (successful === "warehouses")
        expect(
          screen.getByRole("heading", { name: liveWarehouse.name }),
        ).toBeTruthy();
      else expect(screen.getByText("No warehouses yet")).toBeTruthy();
      await act(async () => router.navigate("/items"));
      expectSuccessful();
      expect(fetchMock).toHaveBeenCalledTimes(3);
    },
  );

  it.each([
    ["network", () => Promise.reject(new TypeError("Failed to fetch"))],
    ["invalid JSON", () => Promise.resolve(new Response("{"))],
    ["invalid collection", () => Promise.resolve(Response.json({ items: [] }))],
  ])(
    "offers retry after %s failure without falling back to demo",
    async (_name, fail) => {
      vi.stubGlobal("fetch", vi.fn(fail));
      mountLive();
      await screen.findByText("Unable to load items");
      await screen.findByText("Unable to load warehouses");
      expect(screen.getAllByRole("button", { name: "Retry" })).toHaveLength(2);
      expect(screen.queryByText("Items loaded: 0")).toBeNull();
      expect(screen.queryByText("Cordless Drill")).toBeNull();
    },
  );

  it("keeps edit/delete disabled and links explicitly to the preview", async () => {
    const fetchMock = vi.fn(async () => Response.json([]));
    vi.stubGlobal("fetch", fetchMock);
    const router = mountLive("/items");
    expect(
      (screen.getByRole("button", { name: "Edit item" }) as HTMLButtonElement)
        .disabled,
    ).toBe(true);
    expect(
      screen
        .getByRole("link", { name: "Open demo preview" })
        .getAttribute("href"),
    ).toBe("/demo.html");
    await act(async () => router.navigate("/warehouses"));
    expect(
      (
        screen.getByRole("button", {
          name: "Delete warehouse",
        }) as HTMLButtonElement
      ).disabled,
    ).toBe(true);
    await act(async () => router.navigate("/items/123/edit"));
    expect(
      screen.getByText("This screen is available in the demo preview."),
    ).toBeTruthy();
    expect(screen.queryByRole("textbox")).toBeNull();
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("keeps item transport cancellation independent of the warehouse query", async () => {
    const cancelled = deferredResponse();
    const current = deferredResponse();
    const signals: AbortSignal[] = [];
    vi.stubGlobal(
      "fetch",
      vi.fn((_url: string, options: RequestInit) => {
        signals.push(options.signal as AbortSignal);
        return signals.length === 1 ? cancelled.promise : current.promise;
      }),
    );
    const { result, unmount } = renderHook(() => useCollection("/api/items"), {
      wrapper: StrictMode,
    });
    expect(signals[0].aborted).toBe(true);
    const raw = [{ backendOnly: "unchanged", locations: null }];
    await act(async () => current.resolve(Response.json(raw)));
    expect(result.current.state).toEqual({ phase: "ready", data: raw });
    await act(async () =>
      cancelled.resolve(new Response(null, { status: 500 })),
    );
    expect(result.current.state).toEqual({ phase: "ready", data: raw });
    unmount();
    expect(signals.every((signal) => signal.aborted)).toBe(true);
  });

  it("keeps the demo app available without issuing API requests", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    const router = createMemoryRouter([{ path: "*", element: <App /> }], {
      initialEntries: ["/items"],
    });
    render(
      <DemoInventoryProvider>
        <RouterProvider router={router} />
      </DemoInventoryProvider>,
    );
    await waitFor(() =>
      expect(screen.getByText("Cordless Drill")).toBeTruthy(),
    );
    expect(
      screen.getByRole("link", { name: "Open live data" }).getAttribute("href"),
    ).toBe("/items");
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
