import type { StatusPanelProps } from "./StatusPanel.types";

/** Records stay visible when ready, under a banner, or behind a stale-refresh error. */
export function showsCollection(status: StatusPanelProps | undefined): boolean {
  return (
    !status ||
    status.kind === "banner" ||
    (status.kind === "error" && status.stale)
  );
}
