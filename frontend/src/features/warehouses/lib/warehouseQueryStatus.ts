import type { StatusPanelProps } from "@/shared/ui";
import type { WarehousesQuery } from "../useWarehouses";

export function warehouseQueryStatus(
  query: WarehousesQuery,
  variant: "grid" | "list" = "grid",
): StatusPanelProps | undefined {
  if (query.isPending)
    return { kind: "loading", label: "Loading warehouses", variant };
  if (!query.isError) return;
  const error = {
    kind: "error",
    title: "Unable to load warehouses",
    failure: query.error.failure,
    retrying: query.isFetching,
    onRetry: () => {
      void query.refetch();
    },
  } as const;
  return query.data === undefined
    ? { ...error, stale: false }
    : { ...error, stale: true, fetchedAt: query.dataUpdatedAt };
}
