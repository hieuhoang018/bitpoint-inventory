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
import { useLiveInventory } from "../../src/app/useLiveInventory";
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
  render(<RouterProvider router={router} />);
  return router;
}

beforeEach(() => {
  vi.spyOn(window, "scrollTo").mockImplementation(() => {});
});

afterEach(() => {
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
<<<<<<< HEAD
          Response.json(successful === "items" ? [liveItem] : [liveWarehouse]),
=======
          Response.json(
            successful === "warehouses"
              ? [
                  {
                    id: "1",
                    name: "API warehouse",
                    location: "Helsinki",
                    itemCount: "1",
                  },
                ]
              : [{}],
          ),
>>>>>>> feature/warehouse-api-integration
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
      expectSuccessful();
      expect(screen.getByText(`Unable to load ${failed}`)).toBeTruthy();
      expect(screen.queryByText("private server error")).toBeNull();
      expect(screen.queryByText("Cordless Drill")).toBeNull();

      const retryResponse = deferredResponse();
      fetchMock.mockReturnValueOnce(retryResponse.promise);
      fireEvent.click(
        within(
          screen.getByRole("region", { name: `${failedLabel} data` }),
        ).getByRole("button", { name: "Retry" }),
      );
      expect(screen.getByText(`Loading ${failed}`)).toBeTruthy();
      expectSuccessful();
      await act(async () => retryResponse.resolve(Response.json([])));
      if (failed === "items")
        expect(screen.getByText("No items yet")).toBeTruthy();
      else
        expect(
          screen.getByText("Warehouses", { selector: "dt" }).nextElementSibling
            ?.textContent,
        ).toBe("0");
      expect(fetchMock.mock.calls.map(([url]) => url)).toEqual([
        "/api/items",
        "/api/warehouses",
        `/api/${failed}`,
      ]);

      // The owner stays mounted across collection navigation.
      await act(async () => router.navigate("/warehouses"));
      expect(
<<<<<<< HEAD
        screen.getByText(`Items loaded: ${successful === "items" ? 1 : 0}`),
      ).toBeTruthy();
      await act(async () => router.navigate("/items"));
      expectSuccessful();
=======
        screen.getByRole("heading", { name: "Warehouses", exact: true }),
      ).toBeTruthy();
      expect(
        screen.getByText(
          successful === "warehouses" ? "API warehouse" : "No warehouses yet",
        ),
      ).toBeTruthy();
>>>>>>> feature/warehouse-api-integration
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

  it("exposes raw collections and ignores cancelled StrictMode reads", async () => {
    const cancelled = deferredResponse();
    const current = deferredResponse();
    const signals: AbortSignal[] = [];
    const fetchMock = vi.fn((_url: string, options: RequestInit) => {
      signals.push(options.signal as AbortSignal);
      return signals.length <= 2 ? cancelled.promise : current.promise;
    });
    vi.stubGlobal("fetch", fetchMock);
    const { result, unmount } = renderHook(useLiveInventory, {
      wrapper: StrictMode,
    });
    expect(signals.slice(0, 2).every((signal) => signal.aborted)).toBe(true);
    const raw = [{ backendOnly: "unchanged", locations: null }];
    // Supply a fresh Response to each fetch; both reads may consume their body.
    const response = { ok: true, json: async () => raw } as Response;
    await act(async () => current.resolve(response));
    expect(result.current.items.state).toEqual({ phase: "ready", data: raw });
    expect(result.current.warehouses.state).toEqual({
      phase: "ready",
      data: raw,
    });
    await act(async () =>
      cancelled.resolve(new Response("late failure", { status: 500 })),
    );
    expect(result.current.items.state).toEqual({ phase: "ready", data: raw });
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
