import type { ReactNode } from "react";
import type { ApiFailure } from "@/shared/model";

interface StatusContent {
  readonly title: string;
  /** Frontend-authored plain text, never an arbitrary backend body. */
  readonly message: string;
  /** One polite announcement per transition; off when a parent already announces. */
  readonly announcement?: "polite" | "off";
}

export interface LoadingSkeletonProps {
  readonly label: string;
  readonly variant: "list" | "grid" | "detail";
}

export interface EmptyStateProps extends StatusContent {
  /** Only use after a successful current-key response. */
  readonly scope: "collection" | "filtered";
  readonly actions?: ReactNode;
}

export type ErrorPanelProps = {
  readonly title: string;
  readonly failure: ApiFailure;
  readonly onRetry: () => void;
  readonly retrying: boolean;
  readonly announcement?: "polite" | "off";
} & (
  | { readonly stale: false; readonly fetchedAt?: never }
  | { readonly stale: true; readonly fetchedAt: number }
);

export interface StatusBannerProps extends StatusContent {
  readonly tone: "info" | "success" | "warning" | "error";
  /** Recovery stays in the affected region, not only in a transient notification. */
  readonly actions?: ReactNode;
}

/** Shared panel vocabulary; renderers and state-to-props mapping belong to S1-05/06. */
export type StatusPanelProps =
  | ({ readonly kind: "loading" } & LoadingSkeletonProps)
  | ({ readonly kind: "empty" } & EmptyStateProps)
  | ({ readonly kind: "error" } & ErrorPanelProps)
  | ({ readonly kind: "banner" } & StatusBannerProps);
