import { useId, useRef, useState } from "react";
import { ApiRequestError } from "@/shared/api/errors";
import "./reference-data.css";
export interface ReferenceDraftState {
  readonly dirty: boolean;
  readonly busy: boolean;
}
export function ReferenceNameInput({
  label,
  buttonLabel,
  placeholder,
  initialName = "",
  onSave,
  onReview,
  onCancel,
  onStateChange,
}: {
  readonly label: string;
  readonly buttonLabel: string;
  readonly placeholder?: string;
  readonly initialName?: string;
  readonly onSave: (name: string) => Promise<void>;
  readonly onReview?: (name: string) => Promise<void>;
  readonly onCancel?: () => void;
  readonly onStateChange?: (state: ReferenceDraftState) => void;
}) {
  const id = useId();
  const [name, setName] = useState(initialName);
  const [busy, setBusy] = useState(false);
  const [review, setReview] = useState(false);
  const [error, setError] = useState("");
  const lock = useRef(false);
  async function save() {
    if (lock.current) return;
    const value = name.trim();
    if (!value) {
      setError("Enter a name.");
      return;
    }
    lock.current = true;
    setBusy(true);
    setError("");
    onStateChange?.({ dirty: true, busy: true });
    let success = false;
    try {
      if (review) {
        if (!onReview) return;
        await onReview(value);
      } else await onSave(value);
      success = true;
      setName(initialName);
      setReview(false);
    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : "The name could not be saved. Your entry has been kept.",
      );
      if (error instanceof ApiRequestError && error.uncertain) setReview(true);
    } finally {
      lock.current = false;
      setBusy(false);
      onStateChange?.({ dirty: !success, busy: false });
    }
  }
  return (
    <div className="reference-name">
      <label htmlFor={id}>{label}</label>
      <div className="reference-name__controls">
        <input
          id={id}
          value={name}
          placeholder={placeholder}
          disabled={busy || review}
          aria-invalid={!!error}
          aria-describedby={error ? `${id}-error` : undefined}
          onChange={(event) => {
            setName(event.target.value);
            onStateChange?.({
              dirty: event.target.value !== initialName,
              busy: false,
            });
          }}
          onKeyDown={(event) => {
            if (event.key === "Enter") {
              event.preventDefault();
              event.stopPropagation();
              void save();
            }
          }}
        />
        <button
          type="button"
          className="form-button"
          aria-label={!busy && !review ? buttonLabel : undefined}
          disabled={busy || (review && !onReview)}
          onClick={() => void save()}
        >
          {busy
            ? "Saving…"
            : review
              ? "Check saved name"
              : buttonLabel.startsWith("Add ")
                ? "Add"
                : buttonLabel}
        </button>
        {onCancel && (
          <button
            type="button"
            className="form-button"
            disabled={busy}
            onClick={onCancel}
          >
            Cancel
          </button>
        )}
      </div>
      {error && (
        <p id={`${id}-error`} className="form-error" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
