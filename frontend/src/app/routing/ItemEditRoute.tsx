import { useDemoInventory } from "@/demo/useDemoInventory";
import { ItemEditForm } from "@/features/inventory";
import { ItemDetailRoute } from "./ItemDetailRoute";

export function ItemEditRoute({ itemId, overlay, onClose, onCancel, onSaved }: {
  readonly itemId: string;
  readonly overlay: boolean;
  readonly onClose: () => void;
  readonly onCancel: () => void;
  readonly onSaved: () => void;
}) {
  const { items, warehouses, actions } = useDemoInventory();
  const item = items.find((record) => record.id === itemId);
  if (!item) return <ItemDetailRoute itemId={itemId} overlay={overlay} onClose={onClose} />;
  return <ItemEditForm key={itemId} item={item} warehouses={warehouses} overlay={overlay}
    onSave={(changes) => actions.updateItem(itemId, changes)} onSaved={onSaved}
    onCancel={onCancel} onClose={onClose} />;
}
