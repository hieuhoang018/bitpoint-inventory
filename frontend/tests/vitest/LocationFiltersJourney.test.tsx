import {
  afterAll,
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";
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
import { installFixtureAdapter } from "../fixtures/apiAdapter";
import { fixtureItems, fixtureWarehouses } from "../fixtures/inventoryViews";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

let queryClient: QueryClient;
let restoreAdapter: () => void;

// jsdom has no native dialog implementation; native focus/Escape require separate
// browser acceptance. These shims expose modal content for route assertions.
beforeAll(() => {
  Object.defineProperty(HTMLDialogElement.prototype, "showModal", {
    configurable: true,
    value: function (this: HTMLDialogElement) {
      this.open = true;
    },
  });
  Object.defineProperty(HTMLDialogElement.prototype, "close", {
    configurable: true,
    value: function (this: HTMLDialogElement) {
      this.open = false;
    },
  });
});
afterAll(() => {
  Reflect.deleteProperty(HTMLDialogElement.prototype, "showModal");
  Reflect.deleteProperty(HTMLDialogElement.prototype, "close");
});
beforeEach(() => {
  restoreAdapter = installFixtureAdapter();
  queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  });

  vi.spyOn(window, "scrollTo").mockImplementation(() => {});
});
afterEach(() => {
  cleanup();
  queryClient.clear();
  restoreAdapter();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

function setup(entry: string) {
  const items = fixtureItems.map((item) => ({
    ...item,
    serialNumber: null,
    locations: item.locations.map((location, index) => ({
      ...location,
      id: String(index + 1),
    })),
  }));
  const warehouses = fixtureWarehouses.map(
    ({ id, name, location, reportedItemCount }) => ({
      id,
      name,
      location,
      itemCount: reportedItemCount,
    }),
  );
  vi.stubGlobal("fetch", async (path: string, init: RequestInit) => {
    const url = new URL(path, "http://test");
    switch (url.pathname) {
      case "/api/items": {
        const name = url.searchParams.get("searchByName") ?? "";
        return Response.json(items.filter((item) => item.name.includes(name)));
      }
      case "/api/items/123":
        if (init.method === "PATCH") {
          items[0].name = JSON.parse(String(init.body)).name;
          return Response.json({ message: "Saved." });
        }
        return Response.json(items[0]);
      case "/api/warehouses":
        return Response.json(warehouses);
      case "/api/warehouses/1":
        return Response.json(warehouses[0]);
      case "/api/manufacturers":
      case "/api/device-types":
        return Response.json([]);
      default:
        return new Response(null, { status: 404 });
    }
  });
  const router = createMemoryRouter([{ path: "*", element: <LiveApp /> }], {
    initialEntries: [entry],
  });

  render(
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>,
  );

  return router;
}
describe("all-items and detail filter journeys", () => {
  it("resets all-items filters without changing preferences and supports Back/Forward", async () => {
    const router = setup(
      "/items?warehouseId=1&shelfRow=B&sort=name-desc&view=grid&custom=keep",
    );
    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe(
      "All items",
    );
    expect(await screen.findByText("No matching items")).toBeTruthy();
    const warehouse = screen.getByLabelText("Warehouse") as HTMLSelectElement;
    expect(warehouse.disabled).toBe(false);
    expect(warehouse.value).toBe("value:1");
    fireEvent.click(
      screen.getAllByRole("button", {
        name: "Clear search and filters",
      })[0],
    );
    await waitFor(() =>
      expect(router.state.location.search).not.toContain("shelfRow"),
    );
    expect(router.state.location.pathname).toBe("/items");
    const params = new URLSearchParams(router.state.location.search);
    expect(params.has("warehouseId")).toBe(false);
    expect(params.get("view")).toBe("grid");
    expect(params.get("sort")).toBe("name-desc");
    expect(params.get("custom")).toBe("keep");
    expect(screen.getByRole("table").textContent).toContain("rack-west");
    expect(document.activeElement).toBe(
      screen.getByLabelText("Search text input"),
    );
    await act(async () => {
      await router.navigate(-1);
    });
    expect(screen.getByText("No matching items")).toBeTruthy();
    expect(
      (screen.getByLabelText("Shelf row") as HTMLSelectElement).value,
    ).toBe("value:B");
    await act(async () => {
      await router.navigate(1);
    });
    expect(screen.getByRole("table")).toBeTruthy();
  });

  it("opens all detail locations and restores the exact all-items origin and focus", async () => {
    const router = setup(
      "/items?warehouseId=1&shelfRow=A&shelfBay=03&shelfLocation=02&sort=name-desc",
    );
    const origin =
      router.state.location.pathname + router.state.location.search;
    const link = await screen.findByRole("link", {
      name: "View all locations for Cordless Drill",
    });
    fireEvent.click(link);
    const dialog = await screen.findByRole("dialog", {
      name: "Cordless Drill",
    });
    expect(
      within(dialog).getByRole("heading", { name: "All storage locations" }),
    ).toBeTruthy();
    expect(dialog.textContent).toContain("rack-west");
    expect(dialog.textContent).toContain("BIN-A");
    expect(
      within(
        within(dialog).getByRole("region", { name: "All storage locations" }),
      ).getAllByRole("listitem"),
    ).toHaveLength(3);
    fireEvent.click(within(dialog).getByRole("button", { name: "Close" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(router.state.location.pathname + router.state.location.search).toBe(
      origin,
    );
    expect(document.activeElement?.id).toBe("item-other-locations-link-123");
  });

  it("keeps filter focus on query navigation and projects zero quantities correctly", async () => {
    const router = setup("/items?warehouseId=1&shelfRow=A");
    await screen.findByRole("table");
    const bay = screen.getByLabelText("Shelf bay") as HTMLSelectElement;
    bay.focus();
    fireEvent.change(bay, { target: { value: "value:3" } });
    await waitFor(() =>
      expect(router.state.location.search).toContain("shelfBay=3"),
    );
    expect(document.activeElement).toBe(bay);
    expect(screen.getByRole("table").textContent).toContain("0 pieces");
    expect(screen.getByRole("table").textContent).not.toContain("Cable reel");
  });

  it("keeps warehouse creation and editing without warehouse inventory links", async () => {
    const router = setup("/warehouses");
    expect(
      screen.queryByRole("link", { name: /Browse inventory in/ }),
    ).toBeNull();
    fireEvent.click(
      await screen.findByRole("link", { name: "Edit Main Warehouse" }),
    );
    await screen.findByLabelText("Warehouse name (required)");
    const editDialog = screen.getByRole("dialog", {
      name: "Edit warehouse",
    });
    expect(router.state.location.pathname).toBe("/warehouses/1/edit");
    fireEvent.click(
      await within(editDialog).findByRole("button", { name: "Cancel" }),
    );
    await waitFor(() =>
      expect(router.state.location.pathname).toBe("/warehouses"),
    );
    fireEvent.click(screen.getByRole("link", { name: "Add warehouse" }));
    const createDialog = await screen.findByRole("dialog", {
      name: "Add warehouse",
    });
    expect(router.state.location.pathname).toBe("/warehouses/new");
    fireEvent.click(
      within(createDialog).getByRole("button", { name: "Cancel" }),
    );
    await waitFor(() =>
      expect(router.state.location.pathname).toBe("/warehouses"),
    );
  });

  it("shows not-found for removed warehouse inventory routes", async () => {
    const router = setup("/warehouses/1?warehouseId=2&shelfRow=A");
    for (const pathname of ["/warehouses/1", "/warehouses/404"]) {
      if (router.state.location.pathname !== pathname) {
        await act(async () => {
          await router.navigate(pathname);
        });
      }
      expect(
        screen.getByRole("heading", { level: 1, name: "Page not found" }),
      ).toBeTruthy();
      expect(screen.queryByLabelText("Search text input")).toBeNull();
      expect(screen.queryByRole("table")).toBeNull();
    }
  });

  it("recomputes all-items search after an edit and restores filters even when the originating item is hidden", async () => {
    const router = setup(
      "/items?warehouseId=1&q=Drill&searchMode=name&shelfBay=03",
    );
    fireEvent.click(
      await screen.findByRole("link", {
        name: "View details for Cordless Drill",
      }),
    );
    const detail = await screen.findByRole("dialog", {
      name: "Cordless Drill",
    });
    fireEvent.click(within(detail).getByRole("link", { name: "Edit item" }));
    const nameInput = await screen.findByLabelText("Item name (required)");
    const edit = screen.getByRole("dialog", {
      name: "Edit item",
    });
    fireEvent.change(nameInput, {
      target: { value: "Renamed tool" },
    });
    fireEvent.click(within(edit).getByRole("button", { name: "Save changes" }));
    const updated = await screen.findByRole("dialog", { name: "Renamed tool" });
    fireEvent.click(within(updated).getByRole("button", { name: "Close" }));
    await waitFor(() => expect(router.state.location.pathname).toBe("/items"));
    expect(
      new URLSearchParams(router.state.location.search).get("warehouseId"),
    ).toBe("1");
    expect(
      new URLSearchParams(router.state.location.search).get("shelfBay"),
    ).toBe("03");
    expect(screen.getByText("No matching items")).toBeTruthy();
    expect(document.activeElement).toBe(
      screen.getByRole("heading", { level: 1 }),
    );
  });
});
