import { requestApi } from "./request";
import { inventoryIdSchema } from "@/features/inventory/api/inventoryRead";
import type {
  buildLiveItemCreatePayload,
  buildLiveItemPatch,
} from "@/features/inventory/lib/itemCatalogPayload";
export async function createItem(
  values: ReturnType<typeof buildLiveItemCreatePayload>,
): Promise<void> {
  await requestApi({
    path: "/items",
    method: "POST",
    expectedStatus: 201,
    response: "ack",
    body: values,
  });
}
export async function updateItem(
  id: string,
  values: ReturnType<typeof buildLiveItemPatch>,
): Promise<void> {
  await requestApi({
    path: `/items/${encodeURIComponent(inventoryIdSchema.parse(id))}`,
    method: "PATCH",
    expectedStatus: 200,
    response: "ack",
    body: values,
  });
}

export async function deleteItem(id: string): Promise<void> {
  await requestApi({
    path: `/items/${encodeURIComponent(inventoryIdSchema.parse(id))}`,
    method: "DELETE",
    expectedStatus: 204,
    response: "ack",
  });
}
