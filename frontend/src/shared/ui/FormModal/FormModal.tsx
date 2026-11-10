import { useId, useLayoutEffect, useRef, type ReactNode } from "react";
import { ModalDialog } from "../ModalDialog/ModalDialog";
import type { useFormExit } from "./useFormExit";
import "./forms.css";

export function FormModal({
  title,
  compact = false,
  busy = false,
  exit,
  onCancel,
  children,
}: {
  readonly title: string;
  readonly compact?: boolean;
  readonly busy?: boolean;
  readonly exit: ReturnType<typeof useFormExit>;
  readonly onCancel: () => void;
  readonly children: ReactNode;
}) {
  const titleId = useId();
  const keepRef = useRef<HTMLButtonElement>(null);
  const previousFocus = useRef<HTMLElement | null>(null);
  useLayoutEffect(() => {
    if (exit.blocked) {
      keepRef.current?.focus();
    } else if (previousFocus.current?.isConnected) {
      previousFocus.current.focus();
      previousFocus.current = null;
    }
  }, [exit.blocked]);
  return (
    <ModalDialog
      open
      title={
        exit.blocked
          ? exit.locked
            ? "Please stay on this form"
            : "Discard unsaved changes?"
          : title
      }
      titleId={titleId}
      busy={busy}
      closePolicy={exit.locked ? "blocked" : "confirm-discard"}
      onRequestClose={exit.blocked ? exit.keepEditing : onCancel}
    >
      <div className={`form-modal${compact ? " form-modal--compact" : ""}`}>
        <header className="form-modal__header">
          <div>
            <p className="form-eyebrow">Inventory workspace</p>
            <h2 id={titleId} tabIndex={-1}>
              {exit.blocked
                ? exit.locked
                  ? "Please stay on this form"
                  : "Discard unsaved changes?"
                : title}
            </h2>
          </div>
          <button
            type="button"
            className="form-button"
            onClick={exit.blocked ? exit.keepEditing : onCancel}
            disabled={!exit.blocked && exit.locked}
            aria-label={
              exit.blocked
                ? "Close discard confirmation"
                : `Close ${title.toLowerCase()}`
            }
          >
            ×
          </button>
        </header>
        {exit.blocked && (
          <section className="form-modal__discard stack">
            <p>
              {exit.locked
                ? "Return to the form to check the save status before leaving. A save may still be in progress."
                : "Your changes have not been saved. Discard them to leave this form."}
            </p>
            <div className="form-actions">
              <button
                type="button"
                className="form-button form-button--primary"
                ref={keepRef}
                onClick={exit.keepEditing}
              >
                {exit.locked ? "Stay on this form" : "Keep editing"}
              </button>
              {!exit.locked && (
                <button
                  type="button"
                  className="form-button"
                  onClick={exit.discard}
                >
                  Discard changes
                </button>
              )}
            </div>
          </section>
        )}
        <div
          className="form-modal__content"
          hidden={exit.blocked}
          onFocusCapture={(event) => {
            previousFocus.current = event.target as HTMLElement;
          }}
        >
          {children}
        </div>
      </div>
    </ModalDialog>
  );
}
