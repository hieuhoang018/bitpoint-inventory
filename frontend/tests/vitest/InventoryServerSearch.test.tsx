import { QueryClient } from "@tanstack/react-query";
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
import { installFixtureAdapter, queryWrapper } from "../fixtures/apiAdapter";
import {
  liveItem,
  liveWarehouse,
  locationlessItem,
} from "../fixtures/liveInventory";

let restoreAdapter: () => void;
let client: QueryClient;
beforeEach(() => {
  restoreAdapter = installFixtureAdapter();
  client = new QueryClient();
  vi.spyOn(window, "scrollTo").mockImplementation(() => {});
});
afterEach(() => {
  cleanup();
  client.clear();
  restoreAdapter();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

function mount(entry = "/items") {
  const router = createMemoryRouter([{ path: "*", element: <LiveApp /> }], {
    initialEntries: [entry],
  });
  render(<RouterProvider router={router} />, { wrapper: queryWrapper(client) });
  return router;
}
function respondToSearch(
  search: (url: URL, signal: AbortSignal) => Response | Promise<Response>,
) {
  const mock = vi.fn(async (path: string, options: RequestInit) => {
    const url = new URL(path, "https://example.test");
    if (url.pathname === "/api/warehouses")
      return Response.json([liveWarehouse]);
    if (!url.search) return Response.json([liveItem, locationlessItem]);
    return search(url, options.signal as AbortSignal);
  });
  vi.stubGlobal("fetch", mock);
  return mock;
}
function submit(text: string) {
  const input = screen.getByRole("textbox", { name: "Search text input" });
  fireEvent.change(input, { target: { value: text } });
  fireEvent.submit(input.closest("form")!);
}
function deferred() {
  let resolve!: (response: Response) => void;
  const promise = new Promise<Response>((done) => {
    resolve = done;
  });
  return { promise, resolve };
}
function total() {
  return screen.getByText("Item records").nextElementSibling?.textContent;
}

describe("server search integration", () => {
  it.each([
    ["all", "search"],
    ["name", "searchByName"],
    ["nickname", "searchByNickname"],
    ["barcode", "searchByBarcode"],
    ["serial", "searchBySerialNumber"],
  ])(
    "requests %s mode and displays backend matches without local text matching",
    async (mode, parameter) => {
      const mock = respondToSearch(() => Response.json([liveItem]));
      mount(`/items?q=00123%2B%26&searchMode=${mode}`);
      await screen.findByText(liveItem.name);
      expect(mock.mock.calls.map(([path]) => path)).toContain(
        `/api/items?${parameter}=00123%2B%26`,
      );
      expect(screen.queryByText(locationlessItem.name)).toBeNull();
      expect(total()).toBe("2");
      expect(
        screen.getByText(/1 item record · 2 matching locations/),
      ).toBeTruthy();
    },
  );

  it("hides old-key counts during debounce and keeps filter options after an empty result", async () => {
    const mock = respondToSearch(() => Response.json([]));
    mount();
    await screen.findByText(liveItem.name);
    const input = screen.getByRole("textbox", { name: "Search text input" });
    fireEvent.change(input, { target: { value: "missing" } });
    expect(screen.getByText("Waiting to search")).toBeTruthy();
    expect(screen.queryByText(/2 item records ·/)).toBeNull();
    expect((input as HTMLInputElement).disabled).toBe(false);
    expect(mock.mock.calls.filter(([path]) => path.includes("?"))).toHaveLength(
      0,
    );
    await screen.findByText("No matching items");
    expect(total()).toBe("2");
    expect(
      within(screen.getByLabelText("Shelf row")).getByRole("option", {
        name: "B",
        exact: true,
      }),
    ).toBeTruthy();
    fireEvent.change(screen.getByLabelText("Warehouse"), {
      target: { value: "value:17" },
    });
    fireEvent.change(screen.getByLabelText("Sort by"), {
      target: { value: "name-desc" },
    });
    expect(mock.mock.calls.filter(([path]) => path.includes("?"))).toHaveLength(
      1,
    );
    fireEvent.click(
      screen.getByRole("button", { name: "Clear search", exact: true }),
    );
    await screen.findByText(liveItem.name);
    expect(
      mock.mock.calls.filter(([path]) => path === "/api/items"),
    ).toHaveLength(1);
    expect(
      client
        .getQueryCache()
        .findAll({ queryKey: ["items"] })
        .map((query) => query.queryKey),
    ).toEqual([
      ["items", "list"],
      ["items", "search", "all", "missing"],
    ]);
  });

  it("cancels an obsolete search and cannot display its late response as the current result", async () => {
    const old = deferred();
    const current = deferred();
    const signals = new Map<string, AbortSignal>();
    respondToSearch((url, signal) => {
      const term = url.searchParams.get("search")!;
      signals.set(term, signal);
      return term === "old" ? old.promise : current.promise;
    });
    mount();
    await screen.findByText(liveItem.name);
    submit("old");
    await waitFor(() => expect(signals.has("old")).toBe(true));
    submit("new");
    await waitFor(() => expect(signals.has("new")).toBe(true));
    expect(signals.get("old")?.aborted).toBe(true);
    expect(screen.queryByRole("table")).toBeNull();
    await act(async () => current.resolve(Response.json([locationlessItem])));
    await screen.findByText(locationlessItem.name);
    await act(async () => old.resolve(Response.json([liveItem])));
    expect(screen.queryByText(liveItem.name)).toBeNull();
    expect(screen.getByText(locationlessItem.name)).toBeTruthy();
    expect(screen.queryByText("Unable to search items")).toBeNull();
  });

  it("isolates failed new searches, supports retry, and labels a failed same-key refresh as stale", async () => {
    let fail = false;
    const mock = respondToSearch(() =>
      fail
        ? new Response("private server error", { status: 503 })
        : Response.json([liveItem]),
    );
    mount("/items?q=first");
    await screen.findByText(liveItem.name);
    fail = true;
    submit("second");
    await screen.findByText("Unable to search items");
    expect(screen.queryByRole("table")).toBeNull();
    expect(screen.queryByText("No matching items")).toBeNull();
    expect(screen.queryByText("private server error")).toBeNull();
    fail = false;
    fireEvent.click(screen.getByRole("button", { name: "Retry" }));
    await screen.findByText(liveItem.name);
    fail = true;
    fireEvent.click(screen.getByRole("button", { name: "Refresh inventory" }));
    await screen.findByText("Unable to search items");
    expect(screen.getByText(liveItem.name)).toBeTruthy();
    expect(screen.getByText(/Showing previously loaded data/)).toBeTruthy();
    expect(screen.getByText(/Previously loaded: 1 item record/)).toBeTruthy();
    expect(
      mock.mock.calls.filter(([path]) => path === "/api/items?search=second"),
    ).toHaveLength(3);
  });

  it("shows search results independently when the full snapshot fails", async () => {
    const mock = vi.fn(async (path: string) => {
      if (path === "/api/warehouses") return Response.json([liveWarehouse]);
      if (path === "/api/items") return new Response(null, { status: 503 });
      return Response.json([liveItem]);
    });
    vi.stubGlobal("fetch", mock);
    mount("/items?q=wire");
    await screen.findByText(liveItem.name);
    await screen.findByText("Unable to load items");
    expect(total()).toBe("Unavailable");
    expect(screen.queryByText("No items yet")).toBeNull();
    mock.mockImplementation(async (path) =>
      Response.json(
        path === "/api/warehouses"
          ? [liveWarehouse]
          : [liveItem, locationlessItem],
      ),
    );
    fireEvent.click(screen.getByRole("button", { name: "Retry" }));
    await waitFor(() => expect(total()).toBe("2"));
    expect(
      mock.mock.calls.filter(([path]) => path === "/api/items?search=wire"),
    ).toHaveLength(1);
  });
});
