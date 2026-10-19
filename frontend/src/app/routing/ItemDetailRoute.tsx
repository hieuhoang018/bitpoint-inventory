import { useId } from "react";
import { useDemoInventory } from "@/demo/useDemoInventory";
import { ItemDetailsContent } from "@/features/inventory";
import { ModalDialog } from "@/shared/ui";

export function ItemDetailRoute({ itemId, overlay, onClose }: {
  readonly itemId: string;
  readonly overlay: boolean;
  readonly onClose: () => void;
}) {
  const { items, warehouses } = useDemoInventory();
  const item = items.find((record) => record.id === itemId);
  const titleId = useId();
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
    <ModalDialog open title={item?.name ?? "Item no longer exists"} titleId={titleId} busy={false} closePolicy="allow" onRequestClose={onClose}>
      {content}
    </ModalDialog>
  ) : content;
}
