import type { ReactNode } from "react";
import { ItemDetailScreen } from "@/app/routing/ItemDetailScreen";
import { useItem } from "@/features/items/useItem";
import { useDeleteItem } from "@/features/items/hooks/useDeleteItem";
import { toItemView } from "@/features/items/item.mapper";
import { useWarehouses } from "@/features/warehouses/useWarehouses";
import { ApiRequestError } from "@/shared/api/errors";

interface ItemDetailRouteProps {
  readonly itemId: string;
  readonly onClose: () => void;
  readonly onEdit?: () => void;
  readonly onDelete: () => void;
  readonly feedback?: ReactNode;
}

/**
 * Works as a router between a selected item and item details. Fetches
 * item and warehouse data. Data is then forwards to ItemDetailScreen,
 * which forwards them to ItemDetailsContent.
 * @returns ItemDetailScreen component with the selected item to show
 * details for.
 */
export function ItemDetailRoute({
  itemId,
  onClose,
  onEdit,
  onDelete,
  feedback,
}: ItemDetailRouteProps) {
  const warehousesQuery = useWarehouses();
  const itemQuery = useItem(itemId);
  const deleteMutation = useDeleteItem();

  const warehouses = warehousesQuery.data ?? [];

  let state;

  if (itemQuery.isPending) {
    state = { kind: "loading" } as const;
  } else if (itemQuery.isError) {
    state =
      itemQuery.error instanceof ApiRequestError &&
      itemQuery.error.failure.kind === "http" &&
      itemQuery.error.failure.status === 404
        ? ({ kind: "missing" } as const)
        : ({
            kind: "error",
            failure: {
              kind: "network",
              operation: "getItem",
              userMessage: "Unable to load item details.",
            },
            onRetry: () => {
              void itemQuery.refetch();
            },
            retrying: itemQuery.isFetching,
          } as const);
  } else {
    state = {
      kind: "ready",
      item: toItemView(itemQuery.data, warehouses),
    } as const;
  }

  return (
    <ItemDetailScreen
      live
      itemId={itemId}
      state={state}
      warehouses={warehouses}
      deleteItem={async (id) => {
        await deleteMutation.mutateAsync(id);
        return true;
      }}
      overlay
      onClose={onClose}
      onEdit={onEdit}
      onDelete={onDelete}
      feedback={feedback}
    />
  );
}
