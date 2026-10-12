import type { ApiFailure } from './errors';

export type ResourcePhase = 'idle' | 'loading' | 'ready' | 'error';

export interface RequestIdentity {
  readonly key: string;
  /** Monotonically increasing within the owning resource controller. */
  readonly generation: number;
}

/**
 * One read resource, owned independently for items, warehouses, search or detail.
 * data/requestKey/fetchedAt always describe the same last successful snapshot.
 * A pending request never relabels that snapshot with its own key.
 * See docs/frontend/S1-01-contracts.md for the phase/freshness invariants.
 */
export interface ResourceState<T> {
  readonly phase: ResourcePhase;
  readonly data: T | null;
  /** Keep a failed-refresh error during its retry until a fresh snapshot arrives. */
  readonly error: ApiFailure | null;
  /** True only while reloading the key of an existing snapshot. */
  readonly isRefreshing: boolean;
  /** Key of data, not the key of a pending or failed different-key search. */
  readonly requestKey: string | null;
  /** Time of the last successful snapshot, in Unix epoch milliseconds. */
  readonly fetchedAt: number | null;
  /** Accept a response only when both key and generation still match. */
  readonly activeRequest: RequestIdentity | null;
}

export type MutationPhase =
  | 'idle'
  | 'pending'
  | 'confirmed'
  | 'failed'
  | 'uncertain';

/**
 * Separate from read state: a refresh failure cannot revoke a confirmed write.
 * failed means definite rejection; uncertain requires reconciliation, not retry.
 * A future mutation controller must allow only one dispatched request at a time.
 */
export interface MutationState {
  readonly phase: MutationPhase;
  readonly failure: ApiFailure | null;
}
