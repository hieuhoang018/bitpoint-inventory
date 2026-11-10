import { api } from "./client";
import { toWarehouseView } from "@/features/warehouses/warehouse.mapper";
import {
    warehouseCreateSchema,
    warehouseIdSchema,
    warehousePatchSchema,
    warehouseReadSchema
} from "@/shared/utils/schemas/warehouse.schema";

export async function getWarehouses() {
    const response = await api.get("/warehouses");

    const warehouses = warehouseReadSchema.array().parse(response.data);

    return warehouses.map(toWarehouseView);
}

export async function getWarehouse(id: string) {
    const warehouseId = warehouseIdSchema.parse(id);

    const response = await api.get(`/warehouses/${warehouseId}`);

    const warehouse = warehouseReadSchema.parse(response.data);

    return toWarehouseView(warehouse);
}

export async function createWarehouse(values: unknown) {
    const payload = warehouseCreateSchema.parse(values);

    const response = await api.post("/warehouses", payload);

    const warehouse = warehouseReadSchema.parse(response.data);

    return toWarehouseView(warehouse);
}

export async function updateWarehouse(
    id: string,
    values: unknown
) {
    const warehouseId = warehouseIdSchema.parse(id);
    const payload = warehousePatchSchema.parse(values);

    const response = await api.patch(
        `/warehouses/${warehouseId}`,
        payload
    );

    const warehouse = warehouseReadSchema.parse(response.data);

    return toWarehouseView(warehouse);
}

export async function deleteWarehouse(id: string) {
    const warehouseId = warehouseIdSchema.parse(id);

    await api.delete(`/warehouses/${warehouseId}`);
}