import type { ReactNode } from "react";
import { useDemoInventory } from "@/demo/useDemoInventory";
import { ItemDetailScreen } from "@/app/routing/ItemDetailScreen";
import { demoItemCatalogs } from "./catalogs";
import type { CatalogOption } from "@/features/reference-data/reference.queries";

interface DemoItemDetailRouteProps {
  readonly itemId: string;
  readonly onClose: () => void;
  readonly onEdit?: () => void;
  readonly onDelete: () => void;
  readonly feedback?: ReactNode;
}

function catalogName(
  options: readonly CatalogOption[],
  id: string | null | undefined,
  name: string | null | undefined,
) {
  return id === undefined
    ? name
    : options.find((option) => option.id === id)?.name;
}

/** Demo details stay local; the live detail route remains owned by item integration. */
export function DemoItemDetailRoute({
  itemId,
  onClose,
  onEdit,
  onDelete,
  feedback,
}: DemoItemDetailRouteProps) {
  const { items, warehouses, actions } = useDemoInventory();
  const record = items.find((item) => item.id === itemId);
  const item = record && {
    ...record,
    deviceType: catalogName(
      demoItemCatalogs.deviceTypes,
      record.deviceTypeId,
      record.deviceType,
    ),
    manufacturer: catalogName(
      demoItemCatalogs.manufacturers,
      record.manufacturerId,
      record.manufacturer,
    ),
  };

  return (
    <ItemDetailScreen
      itemId={itemId}
      state={item ? { kind: "ready", item } : { kind: "missing" }}
      warehouses={warehouses}
      deleteItem={actions.deleteItem}
      overlay
      onClose={onClose}
      onEdit={onEdit}
      onDelete={onDelete}
      feedback={feedback}
    />
  );
}
