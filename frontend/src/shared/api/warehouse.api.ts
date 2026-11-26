import {
  warehouseCreateSchema,
  warehouseIdSchema,
  warehousePatchSchema,
  warehouseReadSchema,
  type WarehouseRead,
} from "@/shared/utils/schemas/warehouse.schema";
import { decodeResponse, invalidResponse, requestApi } from "./request";

export async function getWarehouses(
  signal?: AbortSignal,
): Promise<readonly WarehouseRead[]> {
  const data = await requestApi({
    path: "/warehouses",
    method: "GET",
    expectedStatus: 200,
    response: "json",
    signal,
  });
  return decodeResponse(warehouseReadSchema.array(), data, "listWarehouses");
}

export async function getWarehouse(
  id: string,
  signal?: AbortSignal,
): Promise<WarehouseRead> {
  const warehouseId = warehouseIdSchema.parse(id);
  const data = await requestApi({
    path: `/warehouses/${encodeURIComponent(warehouseId)}`,
    method: "GET",
    expectedStatus: 200,
    response: "json",
    signal,
  });
  const warehouse = decodeResponse(warehouseReadSchema, data, "readWarehouse");
  if (warehouse.id !== warehouseId) throw invalidResponse("readWarehouse");
  return warehouse;
}

export async function createWarehouse(values: unknown): Promise<void> {
  await requestApi({
    path: "/warehouses",
    method: "POST",
    body: warehouseCreateSchema.parse(values),
    expectedStatus: 201,
    response: "ack",
  });
}

export async function updateWarehouse(
  id: string,
  values: unknown,
): Promise<void> {
  const warehouseId = warehouseIdSchema.parse(id);
  await requestApi({
    path: `/warehouses/${encodeURIComponent(warehouseId)}`,
    method: "PATCH",
    body: warehousePatchSchema.parse(values),
    expectedStatus: 200,
    response: "ack",
  });
}

export async function deleteWarehouse(id: string): Promise<void> {
  const warehouseId = warehouseIdSchema.parse(id);
  await requestApi({
    path: `/warehouses/${encodeURIComponent(warehouseId)}`,
    method: "DELETE",
    expectedStatus: 204,
    response: "ack",
  });
}
