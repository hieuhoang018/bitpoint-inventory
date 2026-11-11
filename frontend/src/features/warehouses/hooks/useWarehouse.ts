import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createWarehouse, updateWarehouse } from "@/shared/api/warehouse.api";
import { warehouseDetailOptions } from "../warehouse.queries";
import { warehouseKeys } from "../warehouse.keys";
import { toWarehouseView } from "../warehouse.mapper";

/** Cached data cannot authorize an edit; each entry waits for a completed read. */
export function useWarehouse(id: string) {
  const client = useQueryClient();
  const [entry, setEntry] = useState<"loading" | "ready" | "error">("loading");
  const [attempt, setAttempt] = useState(0);
  const query = useQuery({
    ...warehouseDetailOptions(id),
    enabled: false,
    select: toWarehouseView,
  });
  useEffect(() => {
    let active = true;
    const options = warehouseDetailOptions(id);
    void (async () => {
      await client.cancelQueries({ queryKey: options.queryKey, exact: true });
      if (!active) return;
      try {
        await client.fetchQuery({ ...options, staleTime: 0 });
        if (active) setEntry("ready");
      } catch {
        if (active) setEntry("error");
      }
    })();
    return () => {
      active = false;
      void client.cancelQueries({ queryKey: options.queryKey, exact: true });
    };
  }, [client, id, attempt]);
  return {
    ...query,
    entry,
    retry: () => {
      setEntry("loading");
      setAttempt((value) => value + 1);
    },
  };
}

export function useCreateWarehouse() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: createWarehouse,
    retry: false,
    networkMode: "always",
    onSuccess: async () => {
      // A refresh failure must not revoke an acknowledged save; queries show it.
      await client
        .invalidateQueries(
          { queryKey: warehouseKeys.all },
          { throwOnError: true },
        )
        .catch(() => {});
    },
  });
}

export function useUpdateWarehouse() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: ({ id, values }: { id: string; values: unknown }) =>
      updateWarehouse(id, values),
    retry: false,
    networkMode: "always",
    onSuccess: async () => {
      await client
        .invalidateQueries(
          { queryKey: warehouseKeys.all },
          { throwOnError: true },
        )
        .catch(() => {});
    },
  });
}
