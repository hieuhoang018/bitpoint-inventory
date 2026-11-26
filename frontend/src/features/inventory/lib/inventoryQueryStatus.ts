import type { StatusPanelProps } from "@/shared/ui";
import type { InventoryItemsQuery } from "../hooks/useInventoryItems";

export function inventoryQueryStatus(
  query: InventoryItemsQuery,
  searching = false,
): StatusPanelProps | undefined {
  if (query.isPending)
    return {
      kind: "loading",
      label: searching ? "Searching items" : "Loading items",
      variant: "list",
    };
  if (query.isError) {
    const error = {
      kind: "error",
      title: searching ? "Unable to search items" : "Unable to load items",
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
  if (query.isFetching)
    return {
      kind: "banner",
      tone: "info",
      title: "Refreshing items",
      message: `Showing the snapshot loaded at ${new Date(query.dataUpdatedAt).toLocaleString()} while refreshing.`,
    };
}
