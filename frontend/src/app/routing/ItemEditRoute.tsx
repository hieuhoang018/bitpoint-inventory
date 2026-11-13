import { demoItemCatalogs } from "@/demo/catalogs";
import { useId } from "react";
import { useDemoInventory } from "@/demo/useDemoInventory";
import { ItemEditForm } from "@/features/inventory";
import { ModalDialog } from "@/shared/ui";

interface ItemEditRouteProps {
  itemId: string;
  onClose: () => void;
  onCancel: () => void;
  onSaved: () => void;
}

export function ItemEditRoute({
  itemId,
  onClose,
  onCancel,
  onSaved,
}: ItemEditRouteProps) {
  const { items, warehouses, actions } = useDemoInventory();
  const titleId = useId();
  const item = items.find((record) => record.id === itemId);

  if (!item) {
    return (
      <ModalDialog
        open
        title="Item not found for editing"
        titleId={titleId}
        busy={false}
        closePolicy="allow"
        onRequestClose={onClose}
      >
        <h2 id={titleId} tabIndex={-1}>
          Item not found for editing
        </h2>
        <p>Item ID {itemId}</p>
        <p>
          This item could not be opened for editing as it was not found from the
          database.
        </p>
        <button type="button" onClick={onClose}>
          Back to all items
        </button>
      </ModalDialog>
    );
  }

  return (
    <ItemEditForm
      catalogs={demoItemCatalogs}
      key={itemId}
      item={item}
      warehouses={warehouses}
      overlay
      onSave={(changes) => actions.updateItem(itemId, changes)}
      onSaved={onSaved}
      onCancel={onCancel ?? (() => {})}
      onClose={onClose}
    />
  );
}
