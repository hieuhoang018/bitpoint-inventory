import type { SearchMode } from "@/app/routing/navigation.contract";
import { decodeResponse, requestApi } from "@/shared/api/request";
import {
  inventoryItemsReadSchema,
  inventoryItemReadSchema,
  inventoryIdSchema,
} from "./inventoryRead";

const searchParameters: Record<SearchMode, string> = {
  all: "search",
  name: "searchByName",
  nickname: "searchByNickname",
  barcode: "searchByBarcode",
  serial: "searchBySerialNumber",
};

export async function getInventoryItems(
  mode: SearchMode,
  query: string,
  signal?: AbortSignal,
) {
  const params = new URLSearchParams();
  const term = query.trim();
  if (term) params.set(searchParameters[mode], term);
  const data = await requestApi({
    path: "/items",
    method: "GET",
    expectedStatus: 200,
    response: "json",
    params,
    signal,
  });
  const items = decodeResponse(
    inventoryItemsReadSchema,
    data,
    "readInventoryItems",
  );
  const imageRevision = String(Date.now());
  return items.map((item) => ({ ...item, imageRevision }));
}

export async function getInventoryItem(id: string, signal?: AbortSignal) {
  const itemId = inventoryIdSchema.parse(id);
  const item = decodeResponse(
    inventoryItemReadSchema,
    await requestApi({
      path: `/items/${encodeURIComponent(itemId)}`,
      method: "GET",
      expectedStatus: 200,
      response: "json",
      signal,
    }),
    "readItem",
  );
  return { ...item, imageRevision: String(Date.now()) };
}
