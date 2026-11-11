import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AxiosError, CanceledError, type AxiosAdapter } from "axios";
import { api } from "../../src/shared/api/client";
import {
  getWarehouse,
  getWarehouses,
  createWarehouse,
  updateWarehouse,
} from "../../src/shared/api/warehouse.api";

const initialAdapter = api.defaults.adapter;
const warehouse = {
  id: "9007199254740993",
  name: "Depot",
  location: "Espoo",
  itemCount: "0",
};
function respond(status: number, data: unknown = "") {
  const adapter = vi.fn<AxiosAdapter>(async (config) => {
    const response = {
      data: typeof data === "string" ? data : JSON.stringify(data),
      status,
      statusText: "",
      headers: {},
      config,
    };
    if (status >= 400)
      throw new AxiosError(
        "private server response",
        undefined,
        config,
        {},
        response,
      );
    return response;
  });
  api.defaults.adapter = adapter;
  return adapter;
}
beforeEach(() => {
  api.defaults.adapter = initialAdapter;
});
afterEach(() => {
  api.defaults.adapter = initialAdapter;
  vi.restoreAllMocks();
});

describe("warehouse Axios boundary", () => {
  it("uses the shared /api client and validated read data without rounding IDs", async () => {
    const adapter = respond(200, [warehouse]);
    expect(await getWarehouses()).toEqual([{ ...warehouse, itemCount: 0 }]);
    expect(adapter.mock.calls[0][0]).toMatchObject({
      baseURL: "/api",
      url: "/warehouses",
      timeout: 30_000,
    });
  });
  it.each(["", "not JSON", JSON.stringify([{}])])(
    "rejects malformed successful GET body %s",
    async (body) => {
      respond(200, body);
      await expect(getWarehouses()).rejects.toMatchObject({
        failure: { kind: "decode" },
      });
    },
  );
  it("verifies a detail belongs to the requested warehouse", async () => {
    respond(200, warehouse);
    await expect(getWarehouse("1")).rejects.toMatchObject({
      failure: { kind: "decode" },
    });
  });
  it("posts normalized fields and accepts a bodyless acknowledgement", async () => {
    const adapter = respond(201);
    await expect(
      createWarehouse({ name: " Depot ", location: " Espoo " }),
    ).resolves.toBeUndefined();
    const config = adapter.mock.calls[0][0];
    expect(config).toMatchObject({
      url: "/warehouses",
      method: "post",
      data: JSON.stringify({ name: "Depot", location: "Espoo" }),
    });
    expect(config.headers.getContentType()).toContain("application/json");
  });
  it("accepts a message-only PATCH acknowledgement using the exact ID", async () => {
    const adapter = respond(200, { message: "updated" });
    await expect(
      updateWarehouse(warehouse.id, { name: " Renamed " }),
    ).resolves.toBeUndefined();
    expect(adapter.mock.calls[0][0]).toMatchObject({
      url: `/warehouses/${warehouse.id}`,
      data: JSON.stringify({ name: "Renamed" }),
    });
  });
  it("validates before dispatch", async () => {
    const adapter = respond(201);
    await expect(
      createWarehouse({ name: "", location: "Espoo" }),
    ).rejects.toThrow();
    await expect(updateWarehouse("1", {})).rejects.toThrow();
    await expect(getWarehouse("01")).rejects.toThrow();
    expect(adapter).not.toHaveBeenCalled();
  });
  it.each([400, 404, 409])(
    "keeps HTTP %i a definite rejection and hides the body",
    async (status) => {
      const adapter = respond(status, "private server response");
      await expect(
        createWarehouse({ name: "Depot", location: "Espoo" }),
      ).rejects.toMatchObject({
        uncertain: false,
        failure: { kind: "http", status },
      });
      expect(adapter).toHaveBeenCalledTimes(1);
    },
  );
  it.each([204, 500, 503])(
    "treats unexpected status %i after a write as uncertain",
    async (status) => {
      respond(status);
      await expect(
        createWarehouse({ name: "Depot", location: "Espoo" }),
      ).rejects.toMatchObject({ uncertain: true });
    },
  );
  it.each([
    ["ERR_NETWORK", "network"],
    ["ECONNABORTED", "timeout"],
  ])("classifies %s without retrying the write", async (code, kind) => {
    const adapter = vi.fn(async () => {
      throw new AxiosError("private detail", code);
    });
    api.defaults.adapter = adapter;
    await expect(
      createWarehouse({ name: "Depot", location: "Espoo" }),
    ).rejects.toMatchObject({ uncertain: true, failure: { kind } });
    expect(adapter).toHaveBeenCalledTimes(1);
  });
  it("preserves obsolete read cancellation", async () => {
    api.defaults.adapter = async () => {
      throw new CanceledError();
    };
    await expect(getWarehouse("1")).rejects.toSatisfy(
      (error: unknown) => error instanceof CanceledError,
    );
  });
});
