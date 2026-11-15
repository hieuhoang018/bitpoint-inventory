import type { ReactNode } from "react";
import { useDemoInventory } from "@/demo/useDemoInventory";
import { ItemDetailScreen } from "@/app/routing/ItemDetailScreen";

interface DemoItemDetailRouteProps {
  readonly itemId: string;
  readonly onClose: () => void;
  readonly onEdit?: () => void;
  readonly onDelete: () => void;
  readonly feedback?: ReactNode;
}

/** Demo details stay local; the live detail route remains owned by item integration. */
export function DemoItemDetailRoute({
  itemId,
  onClose,
  onEdit,
  onDelete,
  feedback,
}: DemoItemDetailRouteProps) {
  const { items, warehouses, actions } = useDemoInventory();
  const item = items.find((record) => record.id === itemId);

  return (
    <ItemDetailScreen
      itemId={itemId}
      state={item ? { kind: "ready", item } : { kind: "missing" }}
      warehouses={warehouses}
      deleteItem={actions.deleteItem}
      overlay
      onClose={onClose}
      onEdit={onEdit}
      onDelete={onDelete}
      feedback={feedback}
    />
  );
}
