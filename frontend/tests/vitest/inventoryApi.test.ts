import { afterEach, describe, expect, it, vi } from "vitest";
import { CanceledError, type AxiosAdapter } from "axios";
import { api } from "../../src/shared/api/client";
import { getInventoryItems } from "../../src/features/inventory/api/inventory.api";
import { inventoryQueryOptions } from "../../src/features/inventory/api/inventory.queries";
import { liveItem, locationlessItem } from "../fixtures/liveInventory";

const originalAdapter = api.defaults.adapter;
afterEach(() => {
  api.defaults.adapter = originalAdapter;
});

function respond(data: unknown = [liveItem, locationlessItem], status = 200) {
  const adapter = vi.fn<AxiosAdapter>(async (config) => ({
    config,
    data: typeof data === "string" ? data : JSON.stringify(data),
    status,
    statusText: "",
    headers: {},
  }));
  api.defaults.adapter = adapter;
  return adapter;
}

describe("inventory search API contract", () => {
  it.each([
    ["all", "search"],
    ["name", "searchByName"],
    ["nickname", "searchByNickname"],
    ["barcode", "searchByBarcode"],
    ["serial", "searchBySerialNumber"],
  ] as const)(
    "maps %s to exactly %s and preserves encoded text",
    async (mode, parameter) => {
      const adapter = respond();
      const signal = new AbortController().signal;
      const term = "00123 + & / ? % _ å";
      const data = await getInventoryItems(mode, `  ${term}  `, signal);
      const config = adapter.mock.calls[0][0];
      expect(config).toMatchObject({
        baseURL: "/api",
        url: "/items",
        method: "get",
        signal,
      });
      const url = new URL(api.getUri(config), "https://example.test");
      expect([...url.searchParams]).toEqual([[parameter, term]]);
      expect(data[0].id).toBe(liveItem.id);
      expect(data[0].locations).toHaveLength(2);
      expect(data[1].locations).toBeNull();
    },
  );

  it("uses a fresh parameter set for mode changes and no parameter for blank queries", async () => {
    const adapter = respond([]);
    await getInventoryItems("name", "wire");
    await getInventoryItems("barcode", "00123");
    await getInventoryItems("serial", "  ");
    expect(adapter.mock.calls.map(([config]) => api.getUri(config))).toEqual([
      "/api/items?searchByName=wire",
      "/api/items?searchByBarcode=00123",
      "/api/items",
    ]);
    expect(inventoryQueryOptions("serial", "  ").queryKey).toEqual([
      "items",
      "list",
    ]);
    expect(inventoryQueryOptions("barcode", " 00123 ").queryKey).toEqual([
      "items",
      "search",
      "barcode",
      "00123",
    ]);
  });

  it.each(["", "{", { items: [] }, [liveItem, {}]])(
    "rejects invalid successful data: %j",
    async (data) => {
      respond(data);
      await expect(getInventoryItems("all", "wire")).rejects.toMatchObject({
        failure: { kind: "decode" },
      });
    },
  );

  it("rejects unexpected success statuses and preserves cancellation", async () => {
    respond([], 204);
    await expect(getInventoryItems("all", "wire")).rejects.toMatchObject({
      failure: { kind: "http", status: 204 },
    });
    api.defaults.adapter = async () => {
      throw new CanceledError();
    };
    await expect(getInventoryItems("all", "wire")).rejects.toBeInstanceOf(
      CanceledError,
    );
  });
});
