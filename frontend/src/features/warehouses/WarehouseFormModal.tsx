import { useRef, useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import type { WarehouseView } from "@/shared/model";
import type { WarehouseChanges, WarehouseValues } from "@/demo/model";
import {
  warehouseCreateSchema,
  type WarehouseDraft,
} from "@/shared/utils/schemas/warehouse.schema";
import { buildWarehousePatch } from "@/shared/lib/patch";
import { FormModal } from "@/shared/ui/FormModal/FormModal";
import {
  FormField,
  ErrorSummary,
  controlError,
  focusErrorSummary,
} from "@/shared/ui/FormModal/FormFields";
import { useFormExit } from "@/shared/ui/FormModal/useFormExit";

export function WarehouseFormModal({
  warehouse,
  onSave,
  onSaved,
  onCancel,
}: {
  readonly warehouse?: WarehouseView;
  readonly onSave: (values: WarehouseValues | WarehouseChanges) => void;
  readonly onSaved: () => void;
  readonly onCancel: () => void;
}) {
  const [baseline] = useState(warehouse);
  const [saveError, setSaveError] = useState("");
  const saving = useRef(false);
  const {
    register,
    handleSubmit,
    control,
    formState: { errors, isDirty, isSubmitting },
  } = useForm<WarehouseDraft>({
    defaultValues: {
      name: baseline?.name ?? "",
      location: baseline?.location ?? "",
    },
    resolver: zodResolver(warehouseCreateSchema),
    mode: "onSubmit",
    reValidateMode: "onChange",
    shouldUnregister: false,
    shouldFocusError: false,
  });
  const [name, location] = useWatch({ control, name: ["name", "location"] });
  const unchanged =
    baseline &&
    name.trim() === baseline.name.trim() &&
    location.trim() === baseline.location.trim();
  const exit = useFormExit(isDirty);
  return (
    <FormModal
      title={baseline ? "Edit warehouse" : "Add warehouse"}
      compact
      exit={exit}
      onCancel={onCancel}
    >
      <form
        className="record-form"
        noValidate
        onSubmit={(event) =>
          handleSubmit((values) => {
            if (saving.current || unchanged) return;
            saving.current = true;
            setSaveError("");
            try {
              onSave(baseline ? buildWarehousePatch(values, baseline) : values);
              exit.complete(onSaved);
            } catch {
              saving.current = false;
              setSaveError(
                "The warehouse could not be saved. Your entries are still here; review them and try again.",
              );
            }
          }, focusErrorSummary)(event)
        }
      >
        <div className="record-form__body">
          <p className="form-hint">
            Give this warehouse a name and a physical location. Both fields are
            required.
          </p>
          {baseline && (
            <p className="form-notice">
              Warehouse ID {baseline.id} · Reported item count:{" "}
              {baseline.reportedItemCount}
            </p>
          )}
          <FormField
            name="name"
            label="Warehouse name (required)"
            error={errors.name?.message}
          >
            <input
              {...register("name")}
              {...controlError("name", errors.name?.message)}
              required
              autoComplete="off"
            />
          </FormField>
          <FormField
            name="location"
            label="Physical location (required)"
            error={errors.location?.message}
          >
            <input
              {...register("location")}
              {...controlError("location", errors.location?.message)}
              required
              autoComplete="off"
            />
          </FormField>
          <p className="form-hint">Demo data — changes reset on reload</p>
          <ErrorSummary
            issues={[
              {
                name: "name",
                label: "Warehouse name",
                message: errors.name?.message,
              },
              {
                name: "location",
                label: "Physical location",
                message: errors.location?.message,
              },
            ]}
          />
          {saveError && (
            <p className="form-error-summary" role="alert">
              {saveError}
            </p>
          )}
        </div>
        <footer className="form-actions">
          <button type="button" className="form-button" onClick={onCancel}>
            Cancel
          </button>
          <button
            type="submit"
            className="form-button form-button--primary"
            disabled={isSubmitting || Boolean(unchanged)}
          >
            {isSubmitting ? "Saving…" : "Save warehouse"}
          </button>
        </footer>
      </form>
    </FormModal>
  );
}
