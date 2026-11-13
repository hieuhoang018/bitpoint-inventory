import { queryWrapper, installFixtureAdapter } from "../fixtures/apiAdapter";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { createMemoryRouter, RouterProvider } from "react-router";
import { LiveApp } from "../../src/app/LiveApp";
import {
  liveItem,
  liveWarehouse,
  locationlessItem,
} from "../fixtures/liveInventory";

function mount(entry = "/items") {
  const router = createMemoryRouter([{ path: "*", element: <LiveApp /> }], {
    initialEntries: [entry],
  });
  render(<RouterProvider router={router} />, { wrapper: queryWrapper() });
  return router;
}
function mockCollections(
  items: unknown = [liveItem, locationlessItem],
  warehouses: unknown = [liveWarehouse],
) {
  const fetchMock = vi.fn(async (url: string) =>
    Response.json(
      url === "/api/items"
        ? items
        : url === "/api/items?search=001234" || url === "/api/items?search=Live"
          ? [liveItem]
          : url.startsWith("/api/items?")
            ? []
            : warehouses,
    ),
  );
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}
function itemTotal() {
  return screen.getByText("Item records").nextElementSibling?.textContent;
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

describe("live inventory screen", () => {
  it("shows real records, all locations and unknown warehouse IDs", async () => {
    const fetchMock = mockCollections();
    mount();
    await screen.findByRole("table", { name: "Inventory" });
    const row = screen.getByRole("row", { name: /Live cable reel/ });
    expect(within(row).getByText(liveWarehouse.name)).toBeTruthy();
    expect(within(row).getByText("Warehouse name unavailable")).toBeTruthy();
    expect(within(row).queryByText(/Warehouse ID/)).toBeNull();
    expect(within(row).getByText("Quantity: 2.500 kg")).toBeTruthy();
    expect(within(row).getByText("Quantity: 0 kg")).toBeTruthy();
    expect(within(row).getByText("00123456789")).toBeTruthy();
    expect(screen.getByText("No storage locations recorded")).toBeTruthy();
    expect(itemTotal()).toBe("2");
    expect(
      screen.getByRole("link", {
        name: "View details for Live cable reel",
      }),
    ).toBeTruthy();
    
    expect(
      screen.getByRole("link", {
        name: "View details for Adapter without location",
      }),
    ).toBeTruthy();
    expect(fetchMock.mock.calls.map(([url]) => url)).toEqual([
      "/api/items",
      "/api/warehouses",
    ]);
  });

  it("requests server matches, then filters and sorts locally with URL history", async () => {
    const fetchMock = mockCollections();
    const router = mount();
    await screen.findByText(liveItem.name);
    const input = screen.getByRole("textbox", { name: "Search text input" });
    fireEvent.change(input, { target: { value: "001234" } });
    fireEvent.submit(input.closest("form")!);
    expect(router.state.location.search).toContain("q=001234");
    await screen.findByText(liveItem.name);
    expect(screen.queryByText(locationlessItem.name)).toBeNull();
    fireEvent.change(screen.getByLabelText("Warehouse"), {
      target: { value: "value:17" },
    });
    const row = screen.getByRole("row", { name: /Live cable reel/ });
    expect(within(row).queryByText("Quantity: 2.500 kg")).toBeNull();
    expect(within(row).getByText("Quantity: 0 kg")).toBeTruthy();
    fireEvent.click(
      screen.getAllByRole("button", { name: "Clear search and filters" })[0],
    );
    fireEvent.change(screen.getByLabelText("Sort by"), {
      target: { value: "name-desc" },
    });
    expect(screen.getAllByRole("rowheader")[0].textContent).toContain(
      liveItem.name,
    );
    await act(async () => router.navigate(-1));
    expect(screen.getAllByRole("rowheader")[0].textContent).toContain(
      locationlessItem.name,
    );
    expect(fetchMock).toHaveBeenCalledTimes(3);
    expect(fetchMock.mock.calls.map(([url]) => url)).toContain(
      "/api/items?search=001234",
    );
  });

  it("distinguishes a successful empty inventory from no matching records", async () => {
    mockCollections();
    const router = mount("/items?q=unmatched");
    await screen.findByText("No matching items");
    expect(itemTotal()).toBe("2");
    fireEvent.click(
      screen.getAllByRole("button", { name: "Clear search and filters" })[0],
    );
    await screen.findByText(liveItem.name);
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => Response.json([])),
    );
    fireEvent.click(screen.getByRole("button", { name: "Refresh inventory" }));
    await screen.findByText("No items yet");
    expect(itemTotal()).toBe("0");
    expect(router.state.location.pathname).toBe("/items");
  });

  it("shows unavailable counts while loading, then retries a failed item read only", async () => {
    let resolveItems!: (response: Response) => void;
    const pending = new Promise<Response>((resolve) => {
      resolveItems = resolve;
    });
    const fetchMock = vi.fn((url: string) =>
      url === "/api/items"
        ? pending
        : Promise.resolve(Response.json([liveWarehouse])),
    );
    vi.stubGlobal("fetch", fetchMock);
    mount();
    expect(screen.getByText("Loading items")).toBeTruthy();
    expect(itemTotal()).toBe("Unavailable");
    await act(async () =>
      resolveItems(new Response("private database error", { status: 500 })),
    );
    await screen.findByText("Unable to load items");
    expect(itemTotal()).toBe("Unavailable");
    expect(screen.queryByText("No items yet")).toBeNull();
    expect(screen.queryByText("private database error")).toBeNull();
    fetchMock.mockImplementation(async () => Response.json([liveItem]));
    fireEvent.click(screen.getByRole("button", { name: "Retry" }));
    await screen.findByText(liveItem.name);
    expect(fetchMock.mock.calls.map(([url]) => url)).toEqual([
      "/api/items",
      "/api/warehouses",
      "/api/items",
    ]);
  });

  it("keeps inventory usable when warehouse names fail and retries them independently", async () => {
    const fetchMock = vi.fn(async (url: string) =>
      url === "/api/items"
        ? Response.json([liveItem])
        : new Response(null, { status: 503 }),
    );
    vi.stubGlobal("fetch", fetchMock);
    mount();
    await screen.findByText(liveItem.name);
    expect(
      screen.getAllByText("Warehouse name unavailable").length,
    ).toBeGreaterThan(0);
    expect(screen.getByText("Unable to load warehouses")).toBeTruthy();
    expect(itemTotal()).toBe("1");
    fetchMock.mockImplementation(async () => Response.json([liveWarehouse]));
    fireEvent.click(screen.getByRole("button", { name: "Retry" }));
    await screen.findByText(liveWarehouse.name);
    expect(fetchMock.mock.calls.map(([url]) => url)).toEqual([
      "/api/items",
      "/api/warehouses",
      "/api/warehouses",
    ]);
  });

  it.each(["items", "warehouses"])(
    "offers recovery for malformed %s records without inventing empty data",
    async (invalid) => {
      const fetchMock = mockCollections(
        invalid === "items" ? [{}] : [liveItem],
        invalid === "warehouses" ? [{}] : [liveWarehouse],
      );
      mount();
      await screen.findByText(`Unable to load ${invalid}`);
      if (invalid === "items") {
        expect(screen.queryByRole("table")).toBeNull();
        expect(itemTotal()).toBe("Unavailable");
        expect(screen.queryByText("No items yet")).toBeNull();
      } else expect(screen.getByText(liveItem.name)).toBeTruthy();
      fetchMock.mockImplementation(async () =>
        Response.json(invalid === "items" ? [liveItem] : [liveWarehouse]),
      );
      fireEvent.click(screen.getByRole("button", { name: "Retry" }));
      await screen.findByText(
        invalid === "items" ? liveItem.name : liveWarehouse.name,
      );
    },
  );

  it("refreshes from the API without demo fallback and retains URL criteria across navigation", async () => {
    const fetchMock = mockCollections();
    const router = mount("/items?q=Live&sort=name-desc");
    await screen.findByText(liveItem.name);
    fetchMock.mockImplementation(async () =>
      Response.json([{ ...liveItem, name: "Live updated from server" }]),
    );
    fireEvent.click(screen.getByRole("button", { name: "Refresh inventory" }));
    await screen.findByText("Live updated from server");
    await waitFor(() =>
      expect(
        (
          screen.getByRole("button", {
            name: "Refresh inventory",
          }) as HTMLButtonElement
        ).disabled,
      ).toBe(false),
    );
    expect(screen.queryByText(liveItem.name)).toBeNull();
    await act(async () => router.navigate("/warehouses"));
    await act(async () => router.navigate(-1));
    expect(router.state.location.search).toBe("?q=Live&sort=name-desc");
    expect(screen.getByText("Live updated from server")).toBeTruthy();
    expect(fetchMock).toHaveBeenCalledTimes(5);
  });
});
