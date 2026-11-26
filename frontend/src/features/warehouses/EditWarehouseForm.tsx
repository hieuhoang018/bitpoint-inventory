import type { StatusPanelProps } from "@/shared/ui";
import { useWarehouse, useUpdateWarehouse } from "./hooks/useWarehouse";
import type { WarehouseFormRouteProps } from "./LiveWarehouseFormRoute";
import { WarehouseFormModal } from "./WarehouseFormModal";
import { WarehouseRecoveryModal } from "./WarehouseRecoveryModal";

type EditWarehouseFormProps = Omit<WarehouseFormRouteProps, "warehouseId"> & {
  readonly warehouseId: string;
};

export function EditWarehouseForm({
  warehouseId,
  onClose,
  onReview,
  onSaved,
}: EditWarehouseFormProps) {
  const query = useWarehouse(warehouseId);
  const update = useUpdateWarehouse();
  if (query.entry === "ready" && query.data)
    return (
      <WarehouseFormModal
        live
        warehouse={query.data}
        onSave={(values) => update.mutateAsync({ id: warehouseId, values })}
        onCancel={onClose}
        onReview={onReview}
        onSaved={() => onSaved("Warehouse changes saved.")}
      />
    );

  const missing =
    query.entry === "error" &&
    query.error?.failure.kind === "http" &&
    query.error.failure.status === 404;
  let status: StatusPanelProps | undefined;
  if (query.entry === "loading")
    status = {
      kind: "loading",
      label: "Loading warehouse for editing",
      variant: "detail",
    };
  else if (!missing)
    status = {
      kind: "error",
      title: "Unable to load warehouse",
      failure: query.error?.failure ?? {
        kind: "decode",
        operation: "readWarehouse",
        fieldPath: null,
        userMessage: "The warehouse response could not be read. Try again.",
      },
      onRetry: query.retry,
      retrying: false,
      stale: false,
    };
  return (
    <WarehouseRecoveryModal
      title={missing ? "Warehouse no longer exists" : "Edit warehouse"}
      status={status}
      onClose={onClose}
    />
  );
}
