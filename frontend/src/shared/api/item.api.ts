import { requestApi } from "./request";
import { inventoryIdSchema } from "@/features/inventory/api/inventoryRead";
import type {
  buildLiveItemCreatePayload,
  buildLiveItemPatch,
} from "@/features/inventory/lib/itemCatalogPayload";

function itemRequestBody(
  values: Record<string, unknown>,
  images: readonly File[],
): Record<string, unknown> | FormData {
  if (images.length === 0) return values;

  const body = new FormData();
  for (const [field, value] of Object.entries(values)) {
    if (value === undefined) continue;
    // The backend cannot decode scalar nulls from multipart fields. The save
    // workflow must send those changes in a JSON request before uploading files.
    if (value === null) {
      throw new TypeError(
        `Save the cleared ${field} field in a JSON request before uploading images.`,
      );
    }
    body.append(
      field,
      typeof value === "object" ? JSON.stringify(value) : String(value),
    );
  }
  for (const image of images) body.append("images", image);
  return body;
}

export async function createItem(
  values: ReturnType<typeof buildLiveItemCreatePayload>,
  images: readonly File[] = [],
): Promise<void> {
  if ((values.copies ?? 1) > 1 && images.length > 0) {
    throw new Error("Photos can only be uploaded when creating one item.");
  }
  await requestApi({
    path: "/items",
    method: "POST",
    expectedStatus: 201,
    response: "ack",
    body: itemRequestBody(values, images),
  });
}
export async function updateItem(
  id: string,
  values: ReturnType<typeof buildLiveItemPatch>,
  images: readonly File[] = [],
): Promise<void> {
  await requestApi({
    path: `/items/${encodeURIComponent(inventoryIdSchema.parse(id))}`,
    method: "PATCH",
    expectedStatus: 200,
    response: "ack",
    body: itemRequestBody(values, images),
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
