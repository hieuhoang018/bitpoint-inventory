import { useDemoInventory } from "@/demo/useDemoInventory";
import { ItemEditForm } from "@/features/inventory";

interface ItemEditRouteProps {
  itemId: string;
  overlay: boolean;
  onClose: () => void;
  onCancel: () => void;
  onSaved: () => void;
}

export function ItemEditRoute({
  itemId,
  overlay,
  onClose,
  onCancel,
  onSaved,
}: ItemEditRouteProps) {
  const { items, warehouses, actions } = useDemoInventory();
  const item = items.find((record) => record.id === itemId);

  if (!item) {
    return (
      <>
        <h1>Item not found for editing</h1>
        <p>Item ID {itemId}</p>
        <p>
          This item could not be opened for editing as it was not found from the
          database.
        </p>
        <button type="button" onClick={onClose}>
          Back to all items
        </button>
      </>
    );
  }

  return (
    <ItemEditForm
      key={itemId}
      item={item}
      warehouses={warehouses}
      overlay={overlay}
      onSave={(changes) => actions.updateItem(itemId, changes)}
      onSaved={onSaved}
      onCancel={onCancel ?? (() => {})}
      onClose={onClose}
    />
  );
}
