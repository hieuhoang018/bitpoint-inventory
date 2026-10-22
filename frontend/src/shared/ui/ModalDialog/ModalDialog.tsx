import { useLayoutEffect, useRef } from "react";
import type { ModalDialogProps } from "@/shared/contracts";
import "./ModalDialog.css";

/** Content supplies the visible title with titleId and its close action. */
export function ModalDialog({
  open,
  title,
  titleId,
  descriptionId,
  children,
  busy,
  closePolicy,
  initialFocusRef,
  returnFocusRef,
  fallbackFocusRef,
  onRequestClose,
  dismissOnBackdrop = false,
}: ModalDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  useLayoutEffect(() => {
    const dialog = dialogRef.current;
    if (!open || !dialog) return;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    if (!dialog.open) dialog.showModal();
    (initialFocusRef?.current ?? document.getElementById(titleId))?.focus({
      preventScroll: true,
    });
    return () => {
      if (dialog.open) dialog.close();
      document.body.style.overflow = overflow;
      // These refs point outside the dialog; read them at close time on purpose.
      /* eslint-disable react-hooks/exhaustive-deps */
      const target = returnFocusRef?.current?.isConnected
        ? returnFocusRef.current
        : fallbackFocusRef?.current;
      /* eslint-enable react-hooks/exhaustive-deps */
      target?.focus({ preventScroll: true });
    };
  }, [open, titleId, initialFocusRef, returnFocusRef, fallbackFocusRef]);

  return (
    <dialog
      ref={dialogRef}
      className="modal-dialog"
      aria-label={title}
      aria-labelledby={titleId}
      aria-describedby={descriptionId}
      aria-busy={busy || undefined}
      onClick={(event) => {
        if (
          !dismissOnBackdrop ||
          busy ||
          closePolicy === "blocked" ||
          event.target !== event.currentTarget
        )
          return;
        const rect = event.currentTarget.getBoundingClientRect();
        if (
          event.clientX < rect.left ||
          event.clientX > rect.right ||
          event.clientY < rect.top ||
          event.clientY > rect.bottom
        )
          onRequestClose("backdrop");
      }}
      onCancel={(event) => {
        event.preventDefault();
        if (!busy && closePolicy !== "blocked") onRequestClose("escape");
      }}
    >
      {children}
    </dialog>
  );
}
