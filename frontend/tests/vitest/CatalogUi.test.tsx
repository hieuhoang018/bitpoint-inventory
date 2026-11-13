import { afterEach, beforeAll, afterAll, expect, it, vi } from "vitest";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { QueryClient } from "@tanstack/react-query";
import { createMemoryRouter, RouterProvider } from "react-router";
import { installFixtureAdapter, queryWrapper } from "../fixtures/apiAdapter";
import { LiveApp } from "../../src/app/LiveApp";
beforeAll(() => {
  Object.defineProperty(HTMLDialogElement.prototype, "showModal", {
    configurable: true,
    value() {
      this.open = true;
    },
  });
  Object.defineProperty(HTMLDialogElement.prototype, "close", {
    configurable: true,
    value() {
      this.open = false;
    },
  });
});
afterAll(() => {
  Reflect.deleteProperty(HTMLDialogElement.prototype, "showModal");
  Reflect.deleteProperty(HTMLDialogElement.prototype, "close");
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});
function mount(path: string) {
  const restore = installFixtureAdapter();
  const records = {
    manufacturers: [{ manufacturer_id: "1", name: "Maker" }],
    "device-types": [{ device_type_id: "2", name: "Type" }],
  };
  const item = {
    id: "123",
    name: "Existing item",
    manufacturer: "Maker",
    deviceType: "Type",
    barcode: null,
    serialNumber: null,
    price: null,
    unit: null,
    nicknames: null,
    locations: null,
    images: null,
  };
  const writes: {
    method: string;
    path: string;
    body: Record<string, unknown>;
  }[] = [];
  let rejectDelete = false;
  let patchUncertain = false;
  let catalogReadsFail = false;
  let catalogWrite: (() => Promise<Response>) | undefined;
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url: string, init?: RequestInit) => {
      const pathname = new URL(url, "http://test").pathname;
      const method = init?.method ?? "GET";
      const body = init?.body ? JSON.parse(String(init.body)) : {};
      if (method !== "GET") writes.push({ method, path: pathname, body });
      if (pathname === "/api/warehouses") return Response.json([]);
      for (const kind of ["manufacturers", "device-types"] as const) {
        const field =
          kind === "manufacturers" ? "manufacturer_id" : "device_type_id";
        if (!pathname.startsWith(`/api/${kind}`)) continue;
        const list = records[kind] as Record<string, string>[];
        if (method === "POST") {
          if (catalogWrite) return catalogWrite();
          list.push({ [field]: "5", name: body.name });
          return new Response(null, { status: 201 });
        }
        if (method === "PATCH") {
          list[0].name = body.name;
          if (kind === "manufacturers") item.manufacturer = body.name;
          return new Response(null, { status: patchUncertain ? 500 : 200 });
        }
        if (method === "DELETE") {
          if (rejectDelete) return new Response(null, { status: 500 });
          list.splice(0, 1);
          return new Response(null, { status: 204 });
        }
        return catalogReadsFail
          ? new Response(null, { status: 503 })
          : Response.json(list);
      }
      if (pathname.startsWith("/api/items")) {
        if (method !== "GET")
          return new Response(null, { status: method === "POST" ? 201 : 200 });
        return Response.json(pathname === "/api/items" ? [item] : item);
      }
      return new Response(null, { status: 404 });
    }),
  );
  const router = createMemoryRouter([{ path: "*", element: <LiveApp /> }], {
    initialEntries: [path],
  });
  const client = new QueryClient();
  render(<RouterProvider router={router} />, { wrapper: queryWrapper(client) });
  return {
    restore,
    client,
    setPatchUncertain: () => {
      patchUncertain = true;
    },
    setCatalogReadsFail: (value: boolean) => {
      catalogReadsFail = value;
    },
    setCatalogWrite: (value: () => Promise<Response>) => {
      catalogWrite = value;
    },
    writes,
    router,
    records,
    rejectDelete: () => {
      rejectDelete = true;
    },
  };
}
it.each([
  ["manufacturers", "Manufacturers", "manufacturer"],
  ["device-types", "Device types", "device type"],
])(
  "manages %s from a dedicated sidebar page with inline add, rename and delete",
  async (path, title, resource) => {
    const data = mount(`/${path}`);
    try {
      await screen.findByRole("heading", { name: title, level: 1 });
      expect(
        screen
          .getByRole("link", { name: title, exact: true })
          .getAttribute("aria-current"),
      ).toBe("page");
      expect(
        screen.queryByRole("link", { name: /Manage manufacturers/ }),
      ).toBeNull();
      const input = screen.getByRole("textbox", {
        name: `New ${resource}`,
        exact: true,
      });
      fireEvent.change(input, { target: { value: "New catalog entry" } });
      fireEvent.click(
        screen.getByRole("button", { name: `Add ${resource}`, exact: true }),
      );
      await screen.findByText("New catalog entry", { exact: true });
      const name = resource === "manufacturer" ? "Maker" : "Type";
      fireEvent.click(
        screen.getByRole("button", { name: `Rename ${name}`, exact: true }),
      );
      fireEvent.change(
        screen.getByRole("textbox", {
          name: `Rename ${resource}`,
          exact: true,
        }),
        { target: { value: "Renamed" } },
      );
      fireEvent.click(
        screen.getByRole("button", { name: "Save name", exact: true }),
      );
      await screen.findByText("Renamed", { exact: true });
      fireEvent.click(
        screen.getByRole("button", { name: "Delete Renamed", exact: true }),
      );
      const dialog = screen.getByRole("dialog");
      fireEvent.click(
        within(dialog).getByRole("button", { name: "Delete", exact: true }),
      );
      await waitFor(() =>
        expect(screen.queryByText("Renamed", { exact: true })).toBeNull(),
      );
      expect(data.writes.map((w) => w.method)).toEqual([
        "POST",
        "PATCH",
        "DELETE",
      ]);
    } finally {
      data.restore();
    }
  },
);
it.each(["/items/new", "/items/123/edit"])(
  "adds a new catalog name beneath each dropdown without losing the item draft at %s",
  async (path) => {
    const data = mount(path);
    try {
      await screen.findByRole("option", { name: "Maker", exact: true });
      const group = screen.getByRole("group", {
        name: "Manufacturer and device type",
        exact: true,
      });
      expect(within(group).queryByLabelText("Item name (required)")).toBeNull();
      expect(
        screen.queryByRole("button", {
          name: /Refresh manufacturers|Refresh device types/,
        }),
      ).toBeNull();
      expect(
        screen.queryByRole("link", { name: /Manage manufacturers/ }),
      ).toBeNull();
      fireEvent.change(screen.getByLabelText("Item name (required)"), {
        target: { value: "Kept item draft" },
      });
      for (const resource of ["manufacturer", "device type"]) {
        fireEvent.change(
          within(group).getByRole("textbox", {
            name: `New ${resource}`,
            exact: true,
          }),
          { target: { value: `New ${resource}` } },
        );
        fireEvent.click(
          within(group).getByRole("button", {
            name: `Add ${resource}`,
            exact: true,
          }),
        );
        await waitFor(() =>
          expect(
            (
              within(group).getByRole("combobox", {
                name:
                  resource === "manufacturer"
                    ? /^Manufacturer/
                    : /^Device type/,
              }) as HTMLSelectElement
            ).value,
          ).toBe("5"),
        );
      }
      expect(
        (screen.getByLabelText("Item name (required)") as HTMLInputElement)
          .value,
      ).toBe("Kept item draft");
      fireEvent.click(
        screen.getByRole("button", {
          name: path.endsWith("new") ? "Save item" : "Save changes",
          exact: true,
        }),
      );
      await waitFor(() =>
        expect(
          data.writes.filter((w) => w.path.startsWith("/api/items")),
        ).toHaveLength(1),
      );
      expect(data.writes.at(-1)?.body).toMatchObject({
        manufacturerId: 5,
        deviceTypeId: 5,
      });
      await waitFor(() =>
        expect(data.router.state.location.pathname).toBe(
          path.endsWith("new") ? "/items" : "/items/123",
        ),
      );
      expect(screen.queryByText(/Item created\./)).toBeNull();
    } finally {
      data.restore();
    }
  },
);
it("keeps an in-use catalog record when deletion fails", async () => {
  const data = mount("/manufacturers");
  try {
    await screen.findByText("Maker", { exact: true });
    data.rejectDelete();
    fireEvent.click(
      screen.getByRole("button", { name: "Delete Maker", exact: true }),
    );
    fireEvent.click(
      within(screen.getByRole("dialog")).getByRole("button", {
        name: "Delete",
        exact: true,
      }),
    );
    await screen.findByRole("alert");
    expect(data.records.manufacturers).toHaveLength(1);
    expect(data.writes.filter((w) => w.method === "DELETE")).toHaveLength(1);
  } finally {
    data.restore();
  }
});

it.each(["/items/new", "/items/123/edit"])(
  "keeps inline catalog writes separate from item submission at %s",
  async (path) => {
    const data = mount(path);
    try {
      await screen.findByRole("option", { name: "Maker", exact: true });
      let resolve!: (response: Response) => void;
      data.setCatalogWrite(
        () =>
          new Promise((done) => {
            resolve = done;
          }),
      );
      const input = screen.getByRole("textbox", {
        name: "New manufacturer",
        exact: true,
      });
      fireEvent.change(input, { target: { value: "Pending maker" } });
      fireEvent.keyDown(input, { key: "Enter" });
      fireEvent.keyDown(input, { key: "Enter" });
      await waitFor(() =>
        expect(
          data.writes.filter((w) => w.path === "/api/manufacturers"),
        ).toHaveLength(1),
      );
      expect(
        data.writes.filter((w) => w.path.startsWith("/api/items")),
      ).toHaveLength(0);
      const save = screen
        .getByRole("dialog")
        .querySelector('button[type="submit"]')!;
      expect((save as HTMLButtonElement).disabled).toBe(true);
      resolve(new Response(null, { status: 500 }));
      await screen.findByRole("button", {
        name: "Check saved name",
        exact: true,
      });
      expect((input as HTMLInputElement).value).toBe("Pending maker");
      fireEvent.click(
        screen.getByRole("button", { name: "Check saved name", exact: true }),
      );
      await screen.findByText(/saved name is not available yet/);
      expect(
        data.writes.filter((w) => w.path === "/api/manufacturers"),
      ).toHaveLength(1);
    } finally {
      data.restore();
    }
  },
);
it("does not repeat a confirmed inline POST when loading the saved option fails", async () => {
  const data = mount("/items/new");
  try {
    await screen.findByRole("option", { name: "Maker", exact: true });
    const input = screen.getByRole("textbox", {
      name: "New manufacturer",
      exact: true,
    });
    fireEvent.change(input, { target: { value: "Saved maker" } });
    data.setCatalogReadsFail(true);
    fireEvent.click(
      screen.getByRole("button", { name: "Add manufacturer", exact: true }),
    );
    await screen.findByText(
      /name was saved, but its option could not be loaded/,
    );
    data.setCatalogReadsFail(false);
    fireEvent.click(
      screen.getByRole("button", { name: "Check saved name", exact: true }),
    );
    await waitFor(() =>
      expect(
        (
          screen.getByRole("combobox", {
            name: "Manufacturer",
            exact: true,
          }) as HTMLSelectElement
        ).value,
      ).toBe("5"),
    );
    expect(
      data.writes.filter((w) => w.path === "/api/manufacturers"),
    ).toHaveLength(1);
  } finally {
    data.restore();
  }
});
it("protects a new catalog-name draft when cancelling the item form", async () => {
  const data = mount("/items/new");
  try {
    await screen.findByRole("option", { name: "Maker", exact: true });
    fireEvent.change(
      screen.getByRole("textbox", { name: "New manufacturer", exact: true }),
      { target: { value: "Unsaved maker" } },
    );
    fireEvent.click(
      screen.getByRole("button", { name: "Cancel", exact: true }),
    );
    await screen.findByRole("button", { name: "Keep editing", exact: true });
    fireEvent.click(
      screen.getByRole("button", { name: "Keep editing", exact: true }),
    );
    expect(
      (
        screen.getByRole("textbox", {
          name: "New manufacturer",
          exact: true,
        }) as HTMLInputElement
      ).value,
    ).toBe("Unsaved maker");
  } finally {
    data.restore();
  }
});

it("keeps the active rename draft until it is saved or cancelled", async () => {
  const data = mount("/manufacturers");
  try {
    await screen.findByText("Maker", { exact: true });
    fireEvent.change(
      screen.getByRole("textbox", { name: "New manufacturer", exact: true }),
      { target: { value: "Second maker" } },
    );
    fireEvent.click(
      screen.getByRole("button", { name: "Add manufacturer", exact: true }),
    );
    await screen.findByText("Second maker", { exact: true });
    fireEvent.click(
      screen.getByRole("button", { name: "Rename Maker", exact: true }),
    );
    fireEvent.change(
      screen.getByRole("textbox", { name: "Rename manufacturer", exact: true }),
      { target: { value: "Kept rename" } },
    );
    expect(
      (
        screen.getByRole("button", {
          name: "Rename Second maker",
          exact: true,
        }) as HTMLButtonElement
      ).disabled,
    ).toBe(true);
    fireEvent.click(
      screen.getByRole("button", { name: "Cancel", exact: true }),
    );
    fireEvent.click(
      screen.getByRole("link", { name: "Device types", exact: true }),
    );
    await screen.findByRole("heading", { name: "Device types", level: 1 });
    expect(screen.queryByRole("dialog")).toBeNull();
  } finally {
    data.restore();
  }
});
it("refreshes dependent item names after reviewing a committed but uncertain rename", async () => {
  const data = mount("/manufacturers");
  try {
    await screen.findByText("Maker", { exact: true });
    data.setPatchUncertain();
    fireEvent.click(
      screen.getByRole("button", { name: "Rename Maker", exact: true }),
    );
    fireEvent.change(
      screen.getByRole("textbox", { name: "Rename manufacturer", exact: true }),
      { target: { value: "Changed maker" } },
    );
    fireEvent.click(
      screen.getByRole("button", { name: "Save name", exact: true }),
    );
    await screen.findByRole("button", {
      name: "Check saved name",
      exact: true,
    });
    fireEvent.click(
      screen.getByRole("button", { name: "Check saved name", exact: true }),
    );
    await screen.findByText("Changed maker", { exact: true });
    await waitFor(() =>
      expect(
        data.client
          .getQueriesData({ queryKey: ["items"] })
          .some(
            ([, value]) =>
              Array.isArray(value) &&
              value.some((item) => item.manufacturer === "Changed maker"),
          ),
      ).toBe(true),
    );
    expect(data.writes.filter((w) => w.method === "PATCH")).toHaveLength(1);
  } finally {
    data.restore();
  }
});

it("keeps an unrelated rename draft when reviewing an uncertain creation", async () => {
  const data = mount("/manufacturers");
  try {
    await screen.findByText("Maker", { exact: true });
    fireEvent.click(
      screen.getByRole("button", { name: "Rename Maker", exact: true }),
    );
    fireEvent.change(
      screen.getByRole("textbox", { name: "Rename manufacturer", exact: true }),
      { target: { value: "Rename draft stays" } },
    );
    data.setCatalogWrite(async () => new Response(null, { status: 500 }));
    fireEvent.change(
      screen.getByRole("textbox", { name: "New manufacturer", exact: true }),
      { target: { value: "Uncertain new name" } },
    );
    fireEvent.click(
      screen.getByRole("button", { name: "Add manufacturer", exact: true }),
    );
    await screen.findByRole("button", {
      name: "Check saved name",
      exact: true,
    });
    fireEvent.click(
      screen.getByRole("button", { name: "Check saved name", exact: true }),
    );
    await waitFor(() =>
      expect(
        (
          screen.getByRole("textbox", {
            name: "New manufacturer",
            exact: true,
          }) as HTMLInputElement
        ).value,
      ).toBe(""),
    );
    expect(
      (
        screen.getByRole("textbox", {
          name: "Rename manufacturer",
          exact: true,
        }) as HTMLInputElement
      ).value,
    ).toBe("Rename draft stays");
  } finally {
    data.restore();
  }
});
