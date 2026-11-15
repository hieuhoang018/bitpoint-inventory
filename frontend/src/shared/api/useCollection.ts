import { useQuery, type UseQueryResult } from "@tanstack/react-query";
import type { ApiRequestError } from "./errors";
import { collectionOptions } from "./collection.queries";

export function useCollection(
  url: string,
): UseQueryResult<readonly unknown[], ApiRequestError> {
  return useQuery(collectionOptions(url));
}

export type CollectionQuery = ReturnType<typeof useCollection>;
