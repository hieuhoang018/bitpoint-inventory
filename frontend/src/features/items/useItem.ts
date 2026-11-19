import { getInventoryItem } from "@/features/inventory/api/inventory.api";
import { itemKeys } from "./item.keys";
import { queryOptions, useQuery } from "@tanstack/react-query";
export function itemDetailOptions(id: string) {
  return queryOptions({
    queryKey: itemKeys.detail(id),
    queryFn: ({ signal }) => getInventoryItem(id, signal),
    staleTime: 30_000,
    gcTime: 300_000,
    retry: false,
    networkMode: "always",
    refetchOnWindowFocus: false,
  });
}
export function useItem(id: string) {
  return useQuery(itemDetailOptions(id));
}
