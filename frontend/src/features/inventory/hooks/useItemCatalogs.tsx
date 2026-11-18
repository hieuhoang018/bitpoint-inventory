import { createReference } from "@/shared/api/reference.api";
import type { ReferenceKind } from "@/shared/utils/schemas/reference.schema";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { referenceListOptions } from "@/features/reference-data/reference.queries";
import { ApiRequestError } from "@/shared/api/errors";
export function useItemCatalogs() {
  const client = useQueryClient();
  async function selectSaved(kind: ReferenceKind, name: string) {
    const options = await client.fetchQuery({
      ...referenceListOptions(kind),
      staleTime: 0,
    });
    const matches = options.filter((option) => option.name === name);
    if (matches.length !== 1)
      throw new Error(
        "The saved name is not available yet. Check again before adding another.",
      );
    return matches[0].id;
  }
  async function add(kind: ReferenceKind, name: string) {
    await createReference(kind, { name });
    try {
      return await selectSaved(kind, name);
    } catch {
      throw new ApiRequestError(
        {
          kind: "decode",
          operation: "readCatalogs",
          fieldPath: null,
          userMessage:
            "The name was saved, but its option could not be loaded. Check the saved name before trying again.",
        },
        true,
      );
    }
  }
  const manufacturers = useQuery(referenceListOptions("manufacturers"));
  const deviceTypes = useQuery(referenceListOptions("device-types"));
  return {
    add,
    selectSaved,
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
            <p>No {label.toLowerCase()} available. Add a name below.</p>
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
