import { useId, useMemo } from "react";
import { ItemEditForm } from "@/features/inventory";
import { useUpdateItem } from "@/features/items/hooks/useUpdateItem";
import { ModalDialog } from "@/shared/ui";
import { decodeInventoryItems } from "@/features/inventory/api/inventoryRead";
import { InventoryItemsQuery } from "@/features/inventory/hooks/useInventoryItems";
import { WarehousesQuery } from "@/features/warehouses/useWarehouses";
import { itemPatchSchema } from "@/shared/utils/schemas/item.schema";

interface LiveItemEditFormRouteProps {
  readonly itemId: string;
  readonly collection: InventoryItemsQuery;
  readonly warehouses: WarehousesQuery;
  readonly onClose: () => void;
  readonly onCancel: () => void;
  readonly onSaved: () => void;
}

export function LiveItemEditFormRoute({
  itemId,
  collection,
  warehouses,
  onClose,
  onCancel,
  onSaved,
}: LiveItemEditFormRouteProps) {
  const titleId = useId();
  const update = useUpdateItem();

  const item = useMemo(() => {
    if (!collection.data) return undefined;

    try {
      return decodeInventoryItems(collection.data).find(
        (record) => record.id === itemId,
      );
    } catch {
      return undefined;
    }
  }, [collection.data, itemId]);

  if (collection.isPending) {
    return <p>Loading item...</p>;
  }

  if (collection.isError) {
    return (
      <ModalDialog
        open
        title="Unable to load item"
        titleId={titleId}
        busy={false}
        closePolicy="allow"
        onRequestClose={onClose}
      >
        <h2 id={titleId}>Unable to load item</h2>
        <p>The item could not be loaded. Please try again.</p>
        <button type="button" onClick={() => void collection.refetch()}>
          Retry
        </button>
        <button type="button" onClick={onClose}>
          Close
        </button>
      </ModalDialog>
    );
  }

  if (!item) {
    return (
      <ModalDialog
        open
        title="Item not found"
        titleId={titleId}
        busy={false}
        closePolicy="allow"
        onRequestClose={onClose}
      >
        <h2 id={titleId}>Item not found</h2>
        <p>Item ID: {itemId}</p>
        <button type="button" onClick={onClose}>
          Back to items
        </button>
      </ModalDialog>
    );
  }

  return (
    <ItemEditForm
      key={itemId}
      item={item}
      warehouses={warehouses.data}
      overlay
      onSave={(changes) =>
        update.mutateAsync({
          id: itemId,
          values: itemPatchSchema.parse(changes),
        })
      }
      onSaved={onSaved}
      onCancel={onCancel}
      onClose={onClose}
    />
  );
}
