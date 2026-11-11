import { useDemoInventory } from "@/demo/useDemoInventory";
import { WarehouseFormModal } from "@/features/warehouses";
import { FormModal } from "@/shared/ui/FormModal/FormModal";
import { useFormExit } from "@/shared/ui/FormModal/useFormExit";
import type { FormRouteDefinition, FormRouteProps } from "./FormRoute";

export const warehouseFormRoutes: readonly FormRouteDefinition[] = [
  { name: "warehouse-new", Component: WarehouseFormRoute },
  { name: "warehouse-edit", Component: WarehouseFormRoute },
];

function WarehouseFormRoute({ route, onClose, onSaved }: FormRouteProps) {
  const { warehouses, actions } = useDemoInventory();
  if (route.name === "warehouse-new")
    return (
      <WarehouseFormModal
        onSave={(values) => {
          actions.createWarehouse({
            name: values.name!,
            location: values.location!,
          });
        }}
        onSaved={() => onSaved("Warehouse created in demo data.")}
        onCancel={onClose}
      />
    );
  if (route.name !== "warehouse-edit") return null;
  const warehouse = warehouses.find(
    (record) => record.id === route.warehouseId,
  );
  if (!warehouse) return <MissingWarehouse onClose={onClose} />;
  return (
    <WarehouseFormModal
      warehouse={warehouse}
      onSave={(values) => actions.updateWarehouse(warehouse.id, values)}
      onSaved={() => onSaved("Warehouse changes saved in demo data.")}
      onCancel={onClose}
    />
  );
}

function MissingWarehouse({ onClose }: { readonly onClose: () => void }) {
  const exit = useFormExit(false);
  return (
    <FormModal
      title="Warehouse no longer exists"
      compact
      exit={exit}
      onCancel={onClose}
    >
      <div className="record-form__body stack">
        <p>
          Return to the warehouse collection and choose an existing warehouse.
        </p>
        <button className="form-button" onClick={onClose}>
          Back to warehouses
        </button>
      </div>
    </FormModal>
  );
}
