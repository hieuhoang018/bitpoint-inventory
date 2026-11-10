import { afterEach, describe, expect, it, vi } from "vitest";
import {
  createWarehouse,
  updateWarehouse,
  getWarehouse,
  decodeWarehouseCollection,
} from "../../src/features/warehouses/api/warehouseApi";

afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

describe("warehouse HTTP boundary", () => {
  it("maps backend records to views and rejects a malformed collection member", () => {
    expect(
      decodeWarehouseCollection([
        { id: "1", name: "Depot", location: "Espoo", itemCount: "0" },
      ]),
    ).toEqual([
      { id: "1", name: "Depot", location: "Espoo", reportedItemCount: 0 },
    ]);
    expect(decodeWarehouseCollection([])).toEqual([]);
    expect(() =>
      decodeWarehouseCollection([
        { id: "1", name: "Depot", location: "Espoo", itemCount: "0" },
        {},
      ]),
    ).toThrow();
    expect(() => decodeWarehouseCollection({ warehouses: [] })).toThrow();
  });

  it("posts only normalized writable fields and accepts a bodyless 201", async () => {
    const fetchMock = vi.fn(async () => new Response(null, { status: 201 }));
    vi.stubGlobal("fetch", fetchMock);
    await createWarehouse({ name: " Depot ", location: " Espoo " });
    const [url, options] = fetchMock.mock.calls[0] as unknown as [
      string,
      RequestInit,
    ];
    expect(url).toBe("/api/warehouses");
    expect(options.method).toBe("POST");
    expect(new Headers(options.headers).get("Content-Type")).toBe(
      "application/json",
    );
    expect(JSON.parse(options.body as string)).toEqual({
      name: "Depot",
      location: "Espoo",
    });
  });

  it("patches the exact textual id and accepts acknowledgement without a record", async () => {
    const fetchMock = vi.fn(async () =>
      Response.json({ message: "Warehouse updated" }),
    );
    vi.stubGlobal("fetch", fetchMock);
    await updateWarehouse("9007199254740993", { name: " Renamed " });
    const [url, options] = fetchMock.mock.calls[0] as unknown as [
      string,
      RequestInit,
    ];
    expect(url).toBe("/api/warehouses/9007199254740993");
    expect(options.method).toBe("PATCH");
    expect(JSON.parse(options.body as string)).toEqual({ name: "Renamed" });
  });

  it("reads a fresh warehouse record and does not accept malformed detail", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () =>
        Response.json({
          id: "1",
          name: "Fresh",
          location: "Espoo",
          itemCount: "2",
        }),
      ),
    );
    expect(await getWarehouse("1")).toEqual({
      id: "1",
      name: "Fresh",
      location: "Espoo",
      reportedItemCount: 2,
    });
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => Response.json({ id: "1" })),
    );
    await expect(getWarehouse("1")).rejects.toMatchObject({
      failure: { kind: "decode" },
    });
  });

  it("validates ids and writable fields before sending requests", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    await expect(getWarehouse("01")).rejects.toThrow();
    await expect(
      createWarehouse({ name: "", location: "Espoo" }),
    ).rejects.toThrow();
    await expect(updateWarehouse("1", {})).rejects.toThrow();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it.each([400, 404])(
    "treats HTTP %i as a rejected write and never exposes response bodies",
    async (status) => {
      const fetchMock = vi.fn(
        async () => new Response("private server body", { status }),
      );
      vi.stubGlobal("fetch", fetchMock);
      await expect(
        createWarehouse({ name: "Depot", location: "Espoo" }),
      ).rejects.toMatchObject({
        uncertain: false,
        failure: { kind: "http", status },
      });
      expect(fetchMock).toHaveBeenCalledOnce();
    },
  );

  it.each([500, 503, 204])(
    "keeps an unexpected HTTP %i write outcome uncertain without retrying",
    async (status) => {
      const fetchMock = vi.fn(async () => new Response(null, { status }));
      vi.stubGlobal("fetch", fetchMock);
      await expect(
        createWarehouse({ name: "Depot", location: "Espoo" }),
      ).rejects.toMatchObject({ uncertain: true });
      expect(fetchMock).toHaveBeenCalledOnce();
    },
  );

  it("does not repeat a write after connection loss", async () => {
    const fetchMock = vi.fn(async () => {
      throw new TypeError("connection failed");
    });
    vi.stubGlobal("fetch", fetchMock);
    await expect(
      createWarehouse({ name: "Depot", location: "Espoo" }),
    ).rejects.toMatchObject({ uncertain: true, failure: { kind: "network" } });
    expect(fetchMock).toHaveBeenCalledOnce();
  });

  it("times out one pending write and reports uncertainty", async () => {
    vi.useFakeTimers();
    vi.stubGlobal(
      "fetch",
      vi.fn(
        (_url: string, options: RequestInit) =>
          new Promise((_resolve, reject) => {
            options.signal?.addEventListener("abort", () =>
              reject(new DOMException("Aborted", "AbortError")),
            );
          }),
      ),
    );
    const outcome = expect(
      createWarehouse({ name: "Depot", location: "Espoo" }),
    ).rejects.toMatchObject({ uncertain: true, failure: { kind: "timeout" } });
    await vi.advanceTimersByTimeAsync(30_000);
    await outcome;
  });
});
