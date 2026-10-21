import { useId, useState, type ReactNode } from "react";
import { useDemoInventory } from "@/demo/useDemoInventory";
import { ItemDetailsContent } from "@/features/inventory";
import { ModalDialog } from "@/shared/ui";
import { DeleteConfirmation } from "@/features/inventory/components/DeleteConfirmation";

type DetailView = "details" | "delete-confirmation";

export function ItemDetailRoute({ itemId, overlay, onClose, onEdit, onDelete, feedback }: {
  readonly itemId: string;
  readonly overlay: boolean;
  readonly onClose: () => void;
  readonly onEdit?: () => void;
  readonly onDelete: () => void;
  readonly feedback?: ReactNode;
}) {
  const { items, warehouses, actions } = useDemoInventory();
  const item = items.find((record) => record.id === itemId);
  const titleId = useId();
  const [view, setView] = useState<DetailView>("details");
  const [error, setError] = useState<string | null>(null);
  
  function confirmDelete() {
    if (!item) return;

    const deleted = actions.deleteItem(itemId);

    if (deleted) {
      if (onDelete) {
        onDelete();
      } else {
        onClose();
      }
      return;
    }

    setError("This item could not be deleted. It may already be absent.");
  }

  const content = (
    <ItemDetailsContent 
      itemId={itemId}
      state={item ? { kind: "ready", item} : { kind: "missing" }}
      warehouses={warehouses}
      presentation={overlay ? "dialog" : "page"}
      titleId={titleId}
      onClose={onClose}
      onEdit={onEdit}
      editHref={onEdit ? `/items/${itemId}/edit` : undefined}
      feedback={feedback}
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

  if (!overlay) {
    return (
      <>
        {content}

        {view === "delete-confirmation" && item && (
          <DeleteConfirmation
            itemName={item.name}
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
        )}
      </>
    )
  }

  return (
    <>
      <ModalDialog
        open
        title={item?.name ?? "Item no longer exists"}
        titleId={titleId}
        busy={false}
        closePolicy="allow"
        onRequestClose={onClose}
      >
        {content}
      </ModalDialog>

      {view === "delete-confirmation" && item && (
        <ModalDialog
          open
          title="Delete item"
          titleId="delete-confirmation-title"
          busy={false}
          closePolicy="allow"
          onRequestClose={() => {
            setError(null);
            setView("details");
          }}
        >
          <DeleteConfirmation
            itemName={item.name}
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
        </ModalDialog>
      )}
    </>
  )
}
