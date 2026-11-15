import { useDemoInventory } from "@/demo/useDemoInventory";
import { ItemCreateModal } from "@/features/inventory";
import type { FormRouteDefinition, FormRouteProps } from "./FormRoute";

export const itemFormRoutes: readonly FormRouteDefinition[] = [
  { name: "item-new", Component: ItemCreateRoute },
];

function ItemCreateRoute({
  search,
  onClose,
  onSaved,
  createWarehouseHref,
}: FormRouteProps) {
  const { warehouses, items, actions } = useDemoInventory();
  return (
    <ItemCreateModal
      warehouses={warehouses}
      items={items}
      contextWarehouseId={
        new URLSearchParams(search).get("warehouseId") ?? undefined
      }
      createWarehouseHref={createWarehouseHref}
      manufacturers={[]}
      deviceTypes={[]}
      onSave={async (values) => {
        actions.createItem(values);
      }}
      onSaved={() => onSaved("Item created in demo data.")}
      onCancel={onClose}
    />
  );
}
