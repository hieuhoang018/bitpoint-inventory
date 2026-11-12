import { useQuery } from "@tanstack/react-query";
import { referenceListOptions } from "@/features/reference-data/reference.queries";
import { ApiRequestError } from "@/shared/api/errors";
export function useItemCatalogs() {
  const manufacturers = useQuery(referenceListOptions("manufacturers"));
  const deviceTypes = useQuery(referenceListOptions("device-types"));
  return {
    manufacturers,
    deviceTypes,
    data: {
      manufacturers: manufacturers.data ?? [],
      deviceTypes: deviceTypes.data ?? [],
    },
  };
}
export function CatalogFeedback({
  queries,
}: {
  readonly queries: ReturnType<typeof useItemCatalogs>;
}) {
  return (
    <div className="stack">
      <a href="/reference-data" target="_blank" rel="noreferrer">
        Manage manufacturers and device types (opens in a new tab)
      </a>
      {(
        [
          ["Manufacturers", queries.manufacturers],
          ["Device types", queries.deviceTypes],
        ] as const
      ).map(([label, query]) => (
        <div key={label}>
          {query.isPending && (
            <p role="status">Loading {label.toLowerCase()}…</p>
          )}
          {query.isError && (
            <div role="alert">
              <p>
                {label}{" "}
                {query.data
                  ? "could not be refreshed; previous options are shown."
                  : "could not be loaded."}
              </p>
              <button
                type="button"
                className="form-button"
                disabled={query.isFetching}
                onClick={() => void query.refetch()}
              >
                Retry {label.toLowerCase()}
              </button>
            </div>
          )}
          {query.isSuccess && query.data.length === 0 && (
            <p>
              No {label.toLowerCase()} available. Add records through Manage
              manufacturers and device types.
            </p>
          )}
          {query.isSuccess && (
            <button
              type="button"
              className="form-button"
              disabled={query.isFetching}
              onClick={() => void query.refetch()}
            >
              Refresh {label.toLowerCase()}
            </button>
          )}
        </div>
      ))}
    </div>
  );
}
export function requireCurrentCatalogs(
  queries: ReturnType<typeof useItemCatalogs>,
  manufacturerId?: string | null,
  deviceTypeId?: string | null,
) {
  if (
    (manufacturerId && !queries.manufacturers.isSuccess) ||
    (deviceTypeId && !queries.deviceTypes.isSuccess)
  )
    throw new ApiRequestError({
      kind: "decode",
      fieldPath: null,
      operation: "readCatalogs",
      userMessage:
        "Reload the catalog options before saving a new selection. Your draft is still here.",
    });
}
