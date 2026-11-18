import { FormModal } from "@/shared/ui/FormModal/FormModal";
import { useFormExit } from "@/shared/ui/FormModal/useFormExit";
import { StatusPanel, type StatusPanelProps } from "@/shared/ui";

interface WarehouseRecoveryModalProps {
  readonly title: string;
  readonly status?: StatusPanelProps;
  readonly onClose: () => void;
}

export function WarehouseRecoveryModal({
  title,
  status,
  onClose,
}: WarehouseRecoveryModalProps) {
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
