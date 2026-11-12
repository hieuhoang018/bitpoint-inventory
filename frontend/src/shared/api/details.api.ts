import { itemCreateSchema, itemIdSchema, itemPatchSchema, itemReadSchemaNew } from "../utils/schemas/item.schema";
import { api } from "./client";
import { requestApi } from "./request";

export async function getItem(id: string) {
    const response = await api.get(`/items/${id}`);

    return itemReadSchemaNew.parse(response.data);
}

export async function createItem(values: unknown): Promise<void> {
    const payload = itemCreateSchema.parse(values);

    await requestApi({
        path: "items",
        method: "POST",
        body: payload,
        expectedStatus: 201,
        response: "ack"
    });
}

export async function deleteItem(id: string): Promise<void> {
    const itemId = itemIdSchema.parse(id);

    await requestApi({
        path: `/items/${encodeURIComponent(itemId)}`,
        method: "DELETE",
        expectedStatus: 204,
        response: "ack"
    });
}

export async function updateItem(
    id: string,
    values: unknown,
): Promise<void> {
    const itemId = itemIdSchema.parse(id);
    const patch = itemPatchSchema.parse(values);

    await requestApi({
        path: `/items/${encodeURIComponent(itemId)}`,
        method: "PATCH",
        body: patch,
        expectedStatus: 200,
        response: "ack"
    });
}