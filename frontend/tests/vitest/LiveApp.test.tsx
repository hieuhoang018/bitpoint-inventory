import { queryWrapper, installFixtureAdapter } from "../fixtures/apiAdapter";
import { ReactNode, StrictMode } from "react";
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
import { liveItem, liveWarehouse } from "../fixtures/liveInventory";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useLiveInventory } from "../../src/app/useLiveInventory";
import { api } from "../../src/shared/api/client";

function deferredResponse<T>() {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((done) => {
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
  ] satisfies {
    failed: "items" | "warehouses";
    successful: "items" | "warehouses";
  }[])(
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
      const retryResponse = deferredResponse<Response>();
      fetchMock.mockReturnValueOnce(retryResponse.promise);
      fireEvent.click(
        within(
          screen.getByRole("region", { name: `${failedLabel} data` }),
        ).getByRole("button", { name: "Retry" }),
      );
      await screen.findByText(`Loading ${failed}`);
      expectSuccessful();
      await act(async () => retryResponse.resolve(Response.json([])));
      if (failed === "items") await screen.findByText("No items yet");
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

  it("enables live creation, disables deletion for an empty warehouse list", async () => {
    const fetchMock = vi.fn(async () => Response.json([]));
    vi.stubGlobal("fetch", fetchMock);
    const router = mountLive("/items");
    expect(
      screen
        .getByRole("link", { name: "Add item", exact: true })
        .getAttribute("href"),
    ).toBe("/items/new");
    expect(screen.queryByRole("link", { name: /demo preview/i })).toBeNull();
    await act(async () => router.navigate("/warehouses"));
    expect(
      (
        screen.getByRole("button", {
          name: "Delete warehouse",
        }) as HTMLButtonElement
      ).disabled,
    ).toBe(true);
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it.each(["/demo.html", "/screens.html"])(
    "shows page not found at %s",
    (path) => {
      vi.stubGlobal(
        "fetch",
        vi.fn(async () => Response.json([])),
      );
      mountLive(path);
      expect(
        screen.getByRole("heading", { name: "Page not found" }),
      ).toBeTruthy();
    },
  );

  it("keeps item transport cancellation independent of the warehouse query", async () => {
    const itemSignals: AbortSignal[] = [];
    const warehouseSignals: AbortSignal[] = [];
    const originalAdapter = api.defaults.adapter;

    api.defaults.adapter = async (config) => {
      const signal = config.signal as AbortSignal;
      const path = `${config.baseURL ?? ""}${config.url ?? ""}`;

      if (path === "/api/items") {
        itemSignals.push(signal);
        // Stay in flight until the transport is cancelled.
        return new Promise<never>((_, reject) => {
          const abort = () => reject(new DOMException("aborted", "AbortError"));
          if (signal.aborted) abort();
          else signal.addEventListener("abort", abort, { once: true });
        });
      }

      if (path === "/api/warehouses") {
        warehouseSignals.push(signal);
        return {
          config,
          data: JSON.stringify([liveWarehouse]),
          headers: {},
          status: 200,
          statusText: "OK",
        };
      }

      throw new Error(`Unexpected request: ${path}`);
    };

    const client = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });
    const Wrapper = ({ children }: { children: ReactNode }) => (
      <StrictMode>
        <QueryClientProvider client={client}>{children}</QueryClientProvider>
      </StrictMode>
    );
    const { result, unmount } = renderHook(() => useLiveInventory(), {
      wrapper: Wrapper,
    });

    try {
      await waitFor(() => {
        expect(result.current.warehouses.status).toBe("success");
        expect(itemSignals.length).toBeGreaterThan(0);
      });
      expect(result.current.items.status).not.toBe("success"); // still in flight

      await act(async () => {
        await client.cancelQueries({
          predicate: (q) => JSON.stringify(q.queryKey).includes("items"),
        });
      });

      expect(itemSignals.every((s) => s.aborted)).toBe(true);
      expect(warehouseSignals.at(-1)?.aborted).toBe(false);
      expect(result.current.warehouses.status).toBe("success");
    } finally {
      unmount();
      client.clear();
      api.defaults.adapter = originalAdapter;
    }
  });
});
