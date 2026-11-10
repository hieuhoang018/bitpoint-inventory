import { api } from "./client";
import { toWarehouseView } from "@/features/warehouses/warehouse.mapper";
import {
    warehouseCreateSchema,
    warehouseIdSchema,
    warehousePatchSchema,
    warehouseReadSchema,
    type WarehouseRead,
} from "@/shared/utils/schemas/warehouse.schema";

export async function getWarehouses() {
    const response = await api.get("/warehouses");

    const warehouses = warehouseReadSchema.array().parse(response.data);

    // return in warehouseview form (transform backend to fronent format)
    //return warehouses.map()
}

export async function getWarehouse(id: string) {
    const warehouseId = warehouseIdSchema.parse(id);

    const response = await api(`/warehouses/${warehouseId}`);

    const warehouse = warehouseReadSchema.parse(response.data);

    //return in warehouse view (warehouse)
}

export async function createWarehouse(values: unknown) {
    // Something along these lines

    //const payload = warehouseCreateSchema.parse(values);
    //await api.post("/warehouses", payload)
}

export async function updateWarehouse(
    id: string,
    values: unknown
) {
    // something like this
    /*
    const warehouseId = warehouseIdSchema.parse(id);
    const payload = warehousePatchSchema.parse(values);

    await api.patch(`/warehouses/${warehouseId}`, payload);*/
}