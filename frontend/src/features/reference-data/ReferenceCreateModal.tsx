import { useId, useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  referenceCreateSchema as nameSchema,
  type ReferenceCreateValues,
} from "@/shared/utils/schemas/reference.schema";
export type { ReferenceCreateValues } from "@/shared/utils/schemas/reference.schema";
import { ApiRequestError } from "@/shared/api/errors";
import { FormModal } from "@/shared/ui/FormModal/FormModal";
import {
  FormField,
  ErrorSummary,
  controlError,
  focusErrorSummary,
} from "@/shared/ui/FormModal/FormFields";
import { useFormExit } from "@/shared/ui/FormModal/useFormExit";

export interface ReferenceCreateModalProps {
  readonly onSave: (values: ReferenceCreateValues) => Promise<void>;
  readonly onSaved: () => void;
  /** Navigate through the data router so dirty-draft protection can run. */
  readonly onCancel: () => void;
  /** Review existing records before retrying a save whose outcome is unknown. */
  readonly onReview?: () => void;
}

export function ReferenceCreateModal({
  resource,
  onSave,
  onSaved,
  onCancel,
  onReview = onCancel,
}: ReferenceCreateModalProps & {
  readonly resource: "manufacturer" | "device type";
}) {
  const fieldId = useId();
  const [saveError, setSaveError] = useState("");
  const [uncertain, setUncertain] = useState(false);
  const [pending, setPending] = useState(false);
  const saving = useRef(false);
  const errorRef = useRef<HTMLParagraphElement>(null);
  const {
    register,
    handleSubmit,
    formState: { errors, isDirty, isSubmitting },
  } = useForm<ReferenceCreateValues>({
    defaultValues: { name: "" },
    resolver: zodResolver(nameSchema),
    shouldFocusError: false,
  });
  const busy = pending || isSubmitting;
  const exit = useFormExit(isDirty, busy || uncertain);
  async function submit(values: ReferenceCreateValues): Promise<void> {
    if (saving.current || uncertain) return;
    saving.current = true;
    setPending(true);
    setSaveError("");
    try {
      await onSave(values);
    } catch (error) {
      saving.current = false;
      const unknown = error instanceof ApiRequestError && error.uncertain;
      setUncertain(unknown);
      setSaveError(
        unknown
          ? `This ${resource} may have been saved. Review the collection before trying again. Reviewing closes this form and discards its draft.`
          : error instanceof ApiRequestError
            ? error.message
            : `The ${resource} could not be saved. Your entries are still here; try again.`,
      );
      requestAnimationFrame(() => errorRef.current?.focus());
      return;
    } finally {
      setPending(false);
    }
    exit.complete(onSaved);
  }
  const locked = busy || uncertain;
  const label =
    resource === "manufacturer"
      ? "Manufacturer name (required)"
      : "Device type name (required)";
  return (
    <FormModal
      title={`Add ${resource}`}
      compact
      busy={busy}
      exit={exit}
      onCancel={onCancel}
    >
      <form
        className="record-form"
        noValidate
        onSubmit={(event) => handleSubmit(submit, focusErrorSummary)(event)}
      >
        <div className="record-form__body stack">
          <p className="form-hint">Enter a name for this {resource}.</p>
          <FormField name={fieldId} label={label} error={errors.name?.message}>
            <input
              {...register("name")}
              {...controlError(fieldId, errors.name?.message)}
              required
              disabled={locked}
              autoComplete="off"
              placeholder={
                resource === "manufacturer" ? "e.g. Dell" : "e.g. Laptop"
              }
            />
          </FormField>
          <ErrorSummary
            issues={[{ name: fieldId, label, message: errors.name?.message }]}
          />
          {saveError && (
            <p
              className="form-error-summary"
              role="alert"
              tabIndex={-1}
              ref={errorRef}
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
              Review collection
            </button>
          )}
        </div>
        <footer className="form-actions">
          <button
            className="form-button"
            type="button"
            disabled={locked}
            onClick={onCancel}
          >
            Cancel
          </button>
          <button
            className="form-button form-button--primary"
            type="submit"
            disabled={locked}
          >
            {busy ? "Saving…" : `Save ${resource}`}
          </button>
        </footer>
      </form>
    </FormModal>
  );
}
