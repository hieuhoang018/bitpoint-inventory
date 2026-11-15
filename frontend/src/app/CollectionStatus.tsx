import type { useCollection } from "@/shared/api/useCollection.old";
import { StatusPanel } from "@/shared/ui";

export function CollectionStatus({
  label,
  collection: { state, retry },
}: {
  readonly label: string;
  readonly collection: ReturnType<typeof useCollection>;
}) {
  return (
    <section className="stack" aria-label={`${label} data`}>
      <h2>{label}</h2>
      {state.phase === "loading" && (
        <StatusPanel
          kind="loading"
          label={`Loading ${label.toLowerCase()}`}
          variant="list"
        />
      )}
      {state.phase === "error" && (
        <StatusPanel
          kind="error"
          title={`Unable to load ${label.toLowerCase()}`}
          failure={state.error}
          onRetry={retry}
          retrying={false}
          stale={false}
        />
      )}
      {state.phase === "ready" && (
        <p className="panel" role="status">
          {label} loaded: {state.data.length}
        </p>
      )}
    </section>
  );
}
