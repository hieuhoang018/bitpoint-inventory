import { FormModal } from "@/shared/ui/FormModal/FormModal";
import { useFormExit } from "@/shared/ui/FormModal/useFormExit";
import { StatusPanel, type StatusPanelProps } from "@/shared/ui";
import { warehouseIdSchema } from "@/shared/utils/schemas/warehouse.schema";
import { 
  useWarehouse,
  useCreateWarehouse,
  useUpdateWarehouse
} from "./hooks/useWarehouse";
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
  const createMutation = useCreateWarehouse();

  if (warehouseId === undefined)
    return (
      <WarehouseFormModal
        live
        onSave={async (values): Promise<void> => {
          await createMutation.mutateAsync(values)
          return;
        }}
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
  const { data, isLoading, isError, error, refetch } = useWarehouse(warehouseId);
  const updateMutation = useUpdateWarehouse();
  
  if (data) {
    return (
      <WarehouseFormModal
        live
        warehouse={data}
        onSave={async (values): Promise<void> => {
          await updateMutation.mutateAsync({
            id: warehouseId,
            values
          });
          return;
        }}
        onCancel={onClose}
        onReview={onReview}
        onSaved={() => onSaved("Warehouse changes saved.")}
      />
    );
  }
   
  const status: StatusPanelProps | undefined =
    isLoading
      ? {
          kind: "loading",
          label: "Loading warehouse for editing",
          variant: "detail"
        }
      : isError
        ? {
            kind: "error",
            title: "Unable to load warehouse",
            failure: error.failure,
            onRetry: () => refetch(),
            retrying: false,
            stale: false
          } : undefined;
  
  return (
    <RecoveryModal
      title={"Edit warehouse"}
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
