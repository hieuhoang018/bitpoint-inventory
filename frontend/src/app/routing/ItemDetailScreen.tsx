import { useId, useState, type ReactNode } from "react";
import { ItemDetailsContent } from "@/features/inventory";
import { ModalDialog } from "@/shared/ui";
import { DeleteConfirmation } from "@/features/inventory/components/DeleteConfirmation";
import { ItemView, WarehouseView } from "@/shared/model";

type DetailView = "details" | "delete-confirmation";

export interface ItemDetailScreenProps {
    readonly itemId: string;
    readonly item: ItemView | undefined;
    readonly warehouses: readonly WarehouseView[];
    readonly overlay: boolean; // True if shown modal/overlay
    readonly deleteItem: (id: string) => boolean;
    readonly onClose: () => void;
    readonly onEdit?: () => void;
    readonly onDelete: () => void;
    readonly feedback?: ReactNode;
}

/**
 * Component displays an item's details, manages deletion workflows
 * and handles decision on rendering a normal page or modal.
 * @returns Rendered item detail which contains ItemDetails as content
 * as well as delete and edit features which are handled in their own
 * components and handlers.
 */
export function ItemDetailScreen({ 
    itemId,
    item,
    warehouses,
    overlay,
    deleteItem,
    onClose,
    onEdit,
    onDelete,
    feedback
}: ItemDetailScreenProps) {
  const titleId = useId();
  const [view, setView] = useState<DetailView>("details");
  const [error, setError] = useState<string | null>(null);
  
  function confirmDelete() {
    if (!item) return;

    const deleted = deleteItem(itemId);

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

  // Item details content that's used as part of returnal later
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

  // Render normal page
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

  // Render modal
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
