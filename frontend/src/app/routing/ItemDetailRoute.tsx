import type { ReactNode } from "react";
import { useDemoInventory } from "@/demo/useDemoInventory";
import { ItemDetailScreen } from "@/app/routing/ItemDetailScreen";

interface ItemDetailRouteProps {
  readonly itemId: string;
  readonly overlay: boolean;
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
  overlay,
  onClose,
  onEdit,
  onDelete,
  feedback,
}: ItemDetailRouteProps) {
  const { items, warehouses, actions } = useDemoInventory();
  const item = items.find((record) => record.id === itemId);

  return (
    <ItemDetailScreen
      itemId={itemId}
      item={item}
      warehouses={warehouses}
      deleteItem={actions.deleteItem}
      overlay={overlay}
      onClose={onClose}
      onEdit={onEdit}
      onDelete={onDelete}
      feedback={feedback}
    />
  );
}
