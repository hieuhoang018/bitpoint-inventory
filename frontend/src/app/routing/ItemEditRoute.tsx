import { useId } from "react";
import { ItemEditForm } from "@/features/inventory";
import { ModalDialog } from "@/shared/ui";
import { useUpdateItem } from "@/features/items/hooks/useUpdateItem";
import { ItemView, WarehouseView } from "@/shared/model";
import { itemPatchSchema } from "@/shared/utils/schemas/item.schema";

interface ItemEditRouteProps {
  itemId: string;
  item?: ItemView;
  warehouses: readonly WarehouseView[];
  onClose: () => void;
  onCancel: () => void;
  onSaved: () => void;
}

export function ItemEditRoute({
  itemId,
  item,
  warehouses,
  onClose,
  onCancel,
  onSaved,
}: ItemEditRouteProps) {
  const titleId = useId();
  const updateItem = useUpdateItem();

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
      key={itemId}
      item={item}
      warehouses={warehouses}
      overlay
      onSave={(changes) => 
        updateItem.mutateAsync({
          id: itemId,
          values: itemPatchSchema.parse(changes),
        })
      }
      onSaved={onSaved}
      onCancel={onCancel ?? (() => {})}
      onClose={onClose}
    />
  );
}
