import { useId, useState, type ReactNode } from "react";
import { useLocation, useNavigate } from "react-router";
import { ItemDetailsContent, ItemDetailState } from "@/features/inventory";
import { ModalDialog } from "@/shared/ui";
import { DeleteConfirmation } from "@/features/inventory/components/DeleteConfirmation";
import { ItemView, WarehouseView } from "@/shared/model";
import { useDeleteItem } from "@/features/items/hooks/useDeleteItem";

type DetailView = "details" | "delete-confirmation";

export interface ItemDetailScreenProps {
  readonly itemId: string;
  readonly state: ItemDetailState;
  readonly warehouses: readonly WarehouseView[];
  readonly overlay: boolean; // True if shown modal/overlay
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
  state,
  warehouses,
  overlay,
  onClose,
  onEdit,
  onDelete,
  feedback,
}: ItemDetailScreenProps) {
  const titleId = useId();
  const [view, setView] = useState<DetailView>("details");
  const [error, setError] = useState<string | null>(null);

  const location = useLocation();
  const navigate = useNavigate();

  const deleteConfirmationOpen = overlay
    ? (location.state as { itemDeleteConfirmation?: boolean } | null)
        ?.itemDeleteConfirmation === true
    : view === "delete-confirmation";

  const deleteMutation = useDeleteItem();

  const item: ItemView | undefined =
    state.kind === "ready" ? state.item : undefined;

  // TODO create custom hook or something so this can be moved away
  function openDeleteConfirmation() {
    setError(null);

    if (overlay) {
      navigate(location.pathname + location.search + location.hash, {
        state: {
          ...(location.state && typeof location.state === "object"
            ? location.state
            : {}),
          itemDeleteConfirmation: true,
        },
      });
    } else {
      setView("delete-confirmation");
    }
  }

  function closeDeleteConfirmation() {
    if (deleteMutation.isPending) return;

    setError(null);

    if (overlay) {
      void navigate(-1);
    } else {
      setView("details");
    }
  }

  async function confirmDelete() {
    if (!item || deleteMutation.isPending) return;

    setError(null);

    try {
      await deleteMutation.mutateAsync(itemId);

      if (!overlay) {
        setView("details");
      }

      onDelete();
    } catch {
      setError("This item could not be deleted. Please try again.");
    }
  }

  // Item details content that's used as part of returnal later
  const content = (
    <ItemDetailsContent
      itemId={itemId}
      state={state}
      warehouses={warehouses}
      presentation={overlay ? "dialog" : "page"}
      titleId={titleId}
      onClose={onClose}
      onEdit={onEdit}
      editHref={onEdit ? `/items/${itemId}/edit` : undefined}
      feedback={feedback}
      onDelete={item ? openDeleteConfirmation : undefined}
    />
  );

  return (
    <>
      {overlay ? (
        <ModalDialog
          open
          title={
            item?.name ??
            (state.kind === "missing"
              ? "Item no longer exists"
              : "Item details")
          }
          titleId={titleId}
          busy={false}
          closePolicy="allow"
          onRequestClose={onClose}
        >
          {content}
        </ModalDialog>
      ) : (
        content
      )}

      {deleteConfirmationOpen && item && (
        <ModalDialog
          open
          title="Delete item"
          titleId="delete-confirmation-title"
          busy={deleteMutation.isPending}
          closePolicy="allow"
          onRequestClose={closeDeleteConfirmation}
        >
          <DeleteConfirmation
            itemName={item.name}
            pending={deleteMutation.isPending}
            error={error}
            needsReconciliation={false}
            onKeep={closeDeleteConfirmation}
            onConfirm={confirmDelete}
            onReconcile={() => {
              closeDeleteConfirmation();
            }}
          />
        </ModalDialog>
      )}
    </>
  );
}
