import { queryOptions } from "@tanstack/react-query";
import { getReferences } from "@/shared/api/reference.api";
import type { ReferenceKind } from "@/shared/utils/schemas/reference.schema";
export const referenceKeys = {
  list: (kind: ReferenceKind) => ["reference-data", kind] as const,
};
export function referenceListOptions(kind: ReferenceKind) {
  return queryOptions({
    queryKey: referenceKeys.list(kind),
    queryFn: ({ signal }) => getReferences(kind, signal),
    retry: false,
    networkMode: "always",
    staleTime: 30_000,
    refetchOnWindowFocus: false,
  });
}
export interface CatalogOption {
  readonly id: string;
  readonly name: string;
}
export interface ItemCatalogs {
  readonly manufacturers: readonly CatalogOption[];
  readonly deviceTypes: readonly CatalogOption[];
}
