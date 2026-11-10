import { FormModal } from "@/shared/ui/FormModal/FormModal";
import { useFormExit } from "@/shared/ui/FormModal/useFormExit";
import { StatusPanel, type StatusPanelProps } from "@/shared/ui";
import { warehouseIdSchema } from "@/shared/utils/schemas/warehouse.schema";
import { createWarehouse, updateWarehouse } from "./api/warehouseApi";
import { useWarehouse } from "./hooks/useWarehouse";
import { WarehouseFormModal } from "./WarehouseFormModal";

interface FormProps {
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
}: FormProps) {
  if (warehouseId === undefined)
    return (
      <WarehouseFormModal
        live
        onSave={createWarehouse}
        onCancel={onClose}
        onReview={onReview}
        onSaved={() => onSaved("Warehouse created.")}
      />
    );
  if (!warehouseIdSchema.safeParse(warehouseId).success)
    return <RecoveryModal title="Invalid warehouse ID" onClose={onClose} />;
  return (
    <EditWarehouseForm
      warehouseId={warehouseId}
      onClose={onClose}
      onReview={onReview}
      onSaved={onSaved}
    />
  );
}

// move to own file
// import the tanstack query use hook (useWarehouse.new)
function EditWarehouseForm({
  warehouseId,
  onClose,
  onReview,
  onSaved,
}: FormProps & { readonly warehouseId: string }) {
  const { state, retry } = useWarehouse(warehouseId);
  //const { data, isLoading, isError, error, refetch } = useWarehouse(warehouseId);

  //if (data)
  if (state.phase === "ready")
    return (
      <WarehouseFormModal
        live
        warehouse={state.data}
        onSave={(values) => updateWarehouse(warehouseId, values)}
        onCancel={onClose}
        onReview={onReview}
        onSaved={() => onSaved("Warehouse changes saved.")}
      />
    );
  // replace with missing = axioserror check or similar
  const missing =
    state.phase === "error" &&
    state.error.kind === "http" &&
    state.error.status === 404;
  const status: StatusPanelProps | undefined =
    state.phase === "loading"
      ? {
          kind: "loading",
          label: "Loading warehouse for editing",
          variant: "detail",
        }
      : missing
        ? undefined
        : {
            kind: "error",
            title: "Unable to load warehouse",
            failure: state.error,
            onRetry: retry,
            retrying: false,
            stale: false,
          };
  return (
    <RecoveryModal
      title={missing ? "Warehouse no longer exists" : "Edit warehouse"}
      status={status}
      onClose={onClose}
    />
  );
}

// move to own file
function RecoveryModal({
  title,
  status,
  onClose,
}: {
  readonly title: string;
  readonly status?: StatusPanelProps;
  readonly onClose: () => void;
}) {
  const exit = useFormExit(false);
  return (
    <FormModal title={title} compact exit={exit} onCancel={onClose}>
      <div className="record-form__body stack">
        {status ? (
          <StatusPanel {...status} />
        ) : (
          <p>Return to the warehouse list and choose an existing warehouse.</p>
        )}
        <button type="button" className="form-button" onClick={onClose}>
          Back to warehouses
        </button>
      </div>
    </FormModal>
  );
}
