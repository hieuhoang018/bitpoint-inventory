import { itemReadSchemaNew } from "../utils/schemas/item.schema";
import { api } from "./client";

export async function getItem(id: string) {
    const response = await api.get(`/items/${id}`);

    console.log(response);

    return itemReadSchemaNew.parse(response.data);
}