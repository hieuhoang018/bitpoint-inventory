import { warehouseIdSchema } from "@/shared/utils/schemas/warehouse.schema";
import { useCreateWarehouse } from "./hooks/useWarehouse";
import { WarehouseFormModal } from "./WarehouseFormModal";
import { WarehouseRecoveryModal } from "./WarehouseRecoveryModal";
import { EditWarehouseForm } from "./EditWarehouseForm";

export interface WarehouseFormRouteProps {
  readonly warehouseId?: string;
  readonly onClose: () => void;
  readonly onReview: () => void;
  readonly onSaved: (message: string) => void;
}

export function LiveWarehouseFormRoute({
  warehouseId,
  onClose,
  onReview,
  onSaved,
}: WarehouseFormRouteProps) {
  const create = useCreateWarehouse();
  if (warehouseId === undefined)
    return (
      <WarehouseFormModal
        live
        onSave={(values) => create.mutateAsync(values)}
        onCancel={onClose}
        onReview={onReview}
        onSaved={() => onSaved("Warehouse created.")}
      />
    );
  if (!warehouseIdSchema.safeParse(warehouseId).success)
    return (
      <WarehouseRecoveryModal
        title="Invalid warehouse link"
        onClose={onClose}
      />
    );
  return (
    <EditWarehouseForm
      warehouseId={warehouseId}
      onClose={onClose}
      onReview={onReview}
      onSaved={onSaved}
    />
  );
}
