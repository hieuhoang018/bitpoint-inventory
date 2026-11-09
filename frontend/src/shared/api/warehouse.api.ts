import { toWarehouseView } from "@/features/warehouses/warehouse.mapper";
import { warehouseReadSchemaNew } from "../utils/schemas/warehouse.schema";
import { api } from "./client";

export async function getWarehouses() {
    const response = await api.get("/warehouses");
    
    const warehouses = warehouseReadSchemaNew.array().parse(response.data);

    return warehouses.map(toWarehouseView);
}