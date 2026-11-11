import { useId, useMemo } from "react";
import type { WarehouseView } from "@/shared/model";
import { ItemEditForm } from "@/features/inventory";
import { useUpdateItem } from "@/features/items/hooks/useUpdateItem";
import { ModalDialog } from "@/shared/ui";
import { decodeInventoryItems } from "@/features/inventory/api/inventoryRead";
import type { useCollection } from "@/shared/api/useCollection";

interface LiveItemEditFormRouteProps {
  readonly itemId: string;
  readonly collection: ReturnType<typeof useCollection>;
  readonly warehouses: readonly WarehouseView[];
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
    if (collection.state.phase !== "ready") return undefined;

    return decodeInventoryItems(collection.state.data).find(
      (record) => record.id === itemId,
    );
  }, [collection.state, itemId]);

  if (collection.state.phase === "loading") {
    return <p>Loading item...</p>;
  }

  if (collection.state.phase === "error") {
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
        <button type="button" onClick={() => collection.retry()}>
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
      warehouses={warehouses}
      overlay
      onSave={(changes) =>
        update.mutateAsync({ id: itemId, values: changes })
      }
      onSaved={onSaved}
      onCancel={onCancel}
      onClose={onClose}
    />
  );
}