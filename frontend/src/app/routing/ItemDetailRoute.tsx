import { useId, useState } from "react";
import { useDemoInventory } from "@/demo/useDemoInventory";
import { ItemDetailsContent } from "@/features/inventory";
import { ModalDialog } from "@/shared/ui";
import { DeleteConfirmation } from "@/features/inventory/components/DeleteConfirmation";

type DetailView = "details" | "delete-confirmation";

interface ItemDetailRouteProps {
  readonly itemId: string;
  readonly overlay: boolean;
  readonly onClose: () => void;
  readonly onDeleted?: () => void;
}

export function ItemDetailRoute({
  itemId,
  overlay,
  onClose,
  onDeleted,
}: ItemDetailRouteProps) {
  const { items, warehouses, actions } = useDemoInventory();
  const item = items.find((record) => record.id === itemId);
  const titleId = useId();
  const [view, setView] = useState<DetailView>("details");
  const [error, setError] = useState<string | null>(null);
  
  function confirmDelete() {
    if (!item) return;

    const deleted = actions.deleteItem(itemId);

    if (deleted) {
      if (onDeleted) {
        onDeleted();
      } else {
        onClose();
      }
      return;
    }

    setError("This item could not be deleted. It may already be absent.");
  }

  const content = 
    view === "delete-confirmation" && item ? (
      <DeleteConfirmation
        itemName={item.name}
        itemId={item.id}
        locationCount={item.locations.length}
        pending={false}
        error={error}
        needsReconciliation={false}
        onKeep={() => {
          setError(null);
          setView("details");
        }}
        onConfirm={confirmDelete}
        onReconcile={() => {
          setError(null);
          setView("details");
        }}
      />
    ) : (
    <ItemDetailsContent
      itemId={itemId}
      state={item ? { kind: "ready", item } : { kind: "missing" }}
      warehouses={warehouses}
      presentation={overlay ? "dialog" : "page"}
      titleId={titleId}
      onClose={onClose}
      onDelete={
        item
          ? () => {
            setError(null);
            setView("delete-confirmation");
          } 
          : undefined
      }
    />
  );

  if (!overlay) return content;

  return overlay ? (
    <ModalDialog
      open
      title={
        view === "delete-confirmation"
          ? "Delete item"
          : item?.name ?? "Item no longer exists"
      }
      titleId={titleId}
      busy={false}
      closePolicy="allow"
      onRequestClose={onClose}
    >
      {content}
    </ModalDialog>
  ) : content;
}
