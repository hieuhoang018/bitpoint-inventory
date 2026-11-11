import type { WarehouseView } from "@/shared/model";
import type { ApiRequestError } from "@/shared/api/errors";
import { useQuery, type UseQueryResult } from "@tanstack/react-query";
import { warehouseListOptions } from "./warehouse.queries";
import { toWarehouseView } from "./warehouse.mapper";
import type { WarehouseRead } from "@/shared/utils/schemas/warehouse.schema";

const toViews = (rows: readonly WarehouseRead[]) => rows.map(toWarehouseView);

export function useWarehouses(): UseQueryResult<
  readonly WarehouseView[],
  ApiRequestError
> {
  return useQuery({ ...warehouseListOptions, select: toViews });
}

export type WarehousesQuery = ReturnType<typeof useWarehouses>;
