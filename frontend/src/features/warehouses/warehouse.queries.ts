import { queryOptions } from "@tanstack/react-query";
import { getWarehouse, getWarehouses } from "@/shared/api/warehouse.api";
import type { ApiRequestError } from "@/shared/api/errors";
import type { WarehouseRead } from "@/shared/utils/schemas/warehouse.schema";
import { warehouseKeys } from "./warehouse.keys";

const readOptions = {
  staleTime: 30_000,
  gcTime: 300_000,
  retry: false,
  networkMode: "always",
  refetchOnWindowFocus: false,
  refetchOnMount: true,
  refetchOnReconnect: true,
} as const;

export const warehouseListOptions = queryOptions<
  readonly WarehouseRead[],
  ApiRequestError
>({
  ...readOptions,
  queryKey: warehouseKeys.list,
  queryFn: ({ signal }) => getWarehouses(signal),
});

export function warehouseDetailOptions(id: string) {
  return queryOptions<WarehouseRead, ApiRequestError>({
    ...readOptions,
    queryKey: warehouseKeys.detail(id),
    queryFn: ({ signal }) => getWarehouse(id, signal),
  });
}
