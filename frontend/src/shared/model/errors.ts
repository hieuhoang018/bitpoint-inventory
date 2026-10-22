interface FailureContext {
  /** Safe operation description, e.g. "listItems"; exclude payload/query values. */
  readonly operation: string;
  /** Frontend-authored text, never raw response bodies or stack traces. */
  readonly userMessage: string;
}

export interface HttpFailure extends FailureContext {
  readonly kind: "http";
  readonly status: number;
}

export interface NetworkFailure extends FailureContext {
  readonly kind: "network";
  readonly status?: never;
}

export interface TimeoutFailure extends FailureContext {
  readonly kind: "timeout";
  readonly status?: never;
}

export interface DecodeFailure extends FailureContext {
  readonly kind: "decode";
  readonly status?: never;
  /** JSON field path for diagnostics; null when JSON parsing itself fails. */
  readonly fieldPath: string | null;
}

/** Obsolete-read cancellation is cleanup, not a user-visible failure. */
export type ApiFailure =
  | HttpFailure
  | NetworkFailure
  | TimeoutFailure
  | DecodeFailure;
