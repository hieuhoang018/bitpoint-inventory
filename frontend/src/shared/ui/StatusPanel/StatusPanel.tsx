import type { StatusPanelProps } from "./StatusPanel.types";
import "./StatusPanel.css";

export function StatusPanel(props: StatusPanelProps) {
  if (props.kind === "loading") {
    console.log("LOADING STATUS PANEL", props.label);
    return (
      <div
        className={`status-panel panel status-panel--loading status-panel--${props.variant}`}
        role="status"
        aria-busy="true"
      >
        <p>{props.label}</p>
        <div className="status-panel__skeleton" aria-hidden="true">
          <span />
          <span />
          <span />
        </div>
      </div>
    );
  }

  const announcement = props.announcement ?? "polite";

  console.log("STATUS PANEL RENDER", props);

  if (props.kind === "error") {
    return (
      <div
        className="status-panel panel status-panel--error"
        role={announcement === "polite" ? "status" : undefined}
        aria-live={announcement}
      >
        <h3>{props.title}</h3>
        <p>{props.failure.userMessage}</p>
        {props.stale && (
          <p>
            Showing previously loaded data; it may be out of date. Last loaded{" "}
            <time dateTime={new Date(props.fetchedAt).toISOString()}>
              {new Date(props.fetchedAt).toLocaleString()}
            </time>
            .
          </p>
        )}
        <button type="button" onClick={props.onRetry} disabled={props.retrying}>
          {props.retrying ? "Retrying…" : "Retry"}
        </button>
      </div>
    );
  }

  return (
    <div
      className={`status-panel panel status-panel--${props.kind === "banner" ? props.tone : "empty"}`}
      role={announcement === "polite" ? "status" : undefined}
      aria-live={announcement}
    >
      <h3>{props.title}</h3>
      <p>{props.message}</p>
      {props.actions && (
        <div className="status-panel__actions">{props.actions}</div>
      )}
    </div>
  );
}
