import { useRef, useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import type { WarehouseView } from "@/shared/model";
import {
  warehouseCreateSchema,
  type WarehouseDraft,
  type WarehouseCreatePayload,
  type WarehousePatchPayload,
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
import { WarehouseApiError } from "./api/warehouseApi";

export function WarehouseFormModal({
  warehouse,
  onSave,
  onSaved,
  onCancel,
  live = false,
  onReview = onCancel,
}: {
  readonly warehouse?: WarehouseView;
  readonly onSave: (
    values: WarehouseCreatePayload | WarehousePatchPayload,
  ) => void | Promise<void>;
  readonly onSaved: () => void;
  readonly onCancel: () => void;
  readonly live?: boolean;
  readonly onReview?: () => void;
}) {
  const [baseline] = useState(warehouse);
  const [saveError, setSaveError] = useState("");
  const [uncertain, setUncertain] = useState(false);
  const [pending, setPending] = useState(false);
  const errorRef = useRef<HTMLParagraphElement>(null);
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
  const busy = isSubmitting || pending;
  const exit = useFormExit(isDirty, busy || uncertain);
  return (
    <FormModal
      title={baseline ? "Edit warehouse" : "Add warehouse"}
      compact
      busy={busy}
      exit={exit}
      onCancel={onCancel}
    >
      <form
        className="record-form"
        noValidate
        onSubmit={(event) =>
          handleSubmit(async (values) => {
            if (saving.current || unchanged || uncertain) return;
            saving.current = true;
            setPending(true);
            setSaveError("");
            try {
              await onSave(
                baseline ? buildWarehousePatch(values, baseline) : values,
              );
            } catch (error) {
              saving.current = false;
              const unknownOutcome =
                error instanceof WarehouseApiError && error.uncertain;
              setUncertain(unknownOutcome);
              setSaveError(
                unknownOutcome
                  ? "The warehouse may have been saved, but confirmation was not received. Review the warehouse list before attempting another save. Reviewing closes this form and discards its draft."
                  : error instanceof WarehouseApiError
                    ? error.message
                    : "The warehouse could not be saved. Your entries are still here; review them and try again.",
              );
              requestAnimationFrame(() => errorRef.current?.focus());
              return;
            } finally {
              setPending(false);
            }
            exit.complete(onSaved);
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
              disabled={busy || uncertain}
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
              disabled={busy || uncertain}
              autoComplete="off"
            />
          </FormField>
          <p className="form-hint">
            {live
              ? "Changes are saved to the server."
              : "Demo data — changes reset on reload"}
          </p>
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
            <p
              className="form-error-summary"
              role="alert"
              ref={errorRef}
              tabIndex={-1}
            >
              {saveError}
            </p>
          )}
          {uncertain && (
            <button
              className="form-button"
              type="button"
              onClick={() => exit.complete(onReview)}
            >
              Review warehouses
            </button>
          )}
        </div>
        <footer className="form-actions">
          <button
            type="button"
            className="form-button"
            onClick={onCancel}
            disabled={busy || uncertain}
          >
            Cancel
          </button>
          <button
            type="submit"
            className="form-button form-button--primary"
            disabled={busy || uncertain || Boolean(unchanged)}
          >
            {busy ? "Saving…" : "Save warehouse"}
          </button>
        </footer>
      </form>
    </FormModal>
  );
}
