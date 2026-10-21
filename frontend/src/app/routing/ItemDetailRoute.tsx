import { useId, useState } from "react";
import { useDemoInventory } from "@/demo/useDemoInventory";
import { ItemDetailsContent } from "@/features/inventory";
import { ModalDialog } from "@/shared/ui";
import { deleteConfirmation } from "@/features/inventory/components/DeleteConfirmation";

type DetailView = "details" | "delete-confirmation";
type DeleteOutcome = "deleted" | "already-absent";

interface ItemDetailRouteProps {
  readonly itemId: string;
  readonly overlay: boolean;
  readonly onClose: () => void;
  readonly onDeleted?: (outcome: DeleteOutcome) => void | Promise<void>;
}

export function ItemDetailRoute({
  itemId,
  overlay,
  onClose,
  onDeleted,
}: ItemDetailRouteProps) {
  const { items, warehouses } = useDemoInventory();
  const item = items.find((record) => record.id === itemId);
  const titleId = useId();

  const [view, setView] = useState<DetailView>("details");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [needsReconciliation, setNeedsReconciliation] = useState(false);

  const [requestLock] = useState(() => ({ current: false }));

  async function finish(outcome: DeleteOutcome) {
    if (onDeleted) {
      await onDeleted(outcome);
    } else {
      onClose();
    }
  }

  async function confirmDelete() {
    if (!item || requestLock.current || needsReconciliation) return;
  }

  const content = (
    <ItemDetailsContent
      itemId={itemId}
      state={item ? { kind: "ready", item } : { kind: "missing" }}
      warehouses={warehouses}
      presentation={overlay ? "dialog" : "page"}
      titleId={titleId}
      onClose={onClose}
    />
  );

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
