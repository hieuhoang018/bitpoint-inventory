import { queryOptions } from "@tanstack/react-query";
import type { SearchMode } from "@/app/routing/navigation.contract";
import type { ApiRequestError } from "@/shared/api/errors";
import { getInventoryItems } from "./inventory.api";
import type { InventoryItemRead } from "./inventoryRead";

type InventoryKey =
  readonly ["items", "list"] | readonly ["items", "search", SearchMode, string];

export function inventoryQueryOptions(mode: SearchMode = "all", query = "") {
  const term = query.trim();
  const queryKey: InventoryKey = term
    ? ["items", "search", mode, term]
    : ["items", "list"];
  return queryOptions<
    readonly InventoryItemRead[],
    ApiRequestError,
    readonly InventoryItemRead[],
    InventoryKey
  >({
    queryKey,
    queryFn: ({ queryKey: key, signal }) =>
      key[1] === "list"
        ? getInventoryItems("all", "", signal)
        : getInventoryItems(key[2], key[3], signal),
    staleTime: 30_000,
    gcTime: 300_000,
    retry: false,
    networkMode: "always",
    refetchOnWindowFocus: false,
    refetchOnMount: true,
    refetchOnReconnect: true,
  });
}
