import type { ReactNode, RefObject } from "react";

export type DialogCloseReason = "escape" | "close-button" | "backdrop";
export type DialogClosePolicy = "allow" | "confirm-discard" | "blocked";

/** Native dialog wrapper; children provide the visible heading with titleId. */
export type ModalDialogProps = {
  readonly open: boolean;
  readonly title: string;
  readonly titleId: string;
  readonly children: ReactNode;
  readonly busy: boolean;
  /** Dirty forms confirm; pending/uncertain writes block silent dismissal. */
  readonly closePolicy: DialogClosePolicy;
  /** Default false. Backdrop dismissal, when enabled, uses the same close policy. */
  readonly dismissOnBackdrop?: boolean;
  /** Default: title/first meaningful field. Destructive dialogs pass Keep/Cancel. */
  readonly initialFocusRef?: RefObject<HTMLElement | null>;
  readonly returnFocusRef?: RefObject<HTMLElement | null>;
  /** Page heading to focus if the initiating control is no longer mounted. */
  readonly fallbackFocusRef?: RefObject<HTMLElement | null>;
  /** Intent only: the controller decides when to set open=false. */
  readonly onRequestClose: (reason: DialogCloseReason) => void;
} & (
  | { readonly description: string; readonly descriptionId: string }
  | { readonly description?: never; readonly descriptionId?: never }
);
