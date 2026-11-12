import type { SearchMode } from "@/app/routing/navigation.contract";
import { decodeResponse, requestApi } from "@/shared/api/request";
import { inventoryItemsReadSchema } from "./inventoryRead";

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
  return decodeResponse(inventoryItemsReadSchema, data, "readInventoryItems");
}
