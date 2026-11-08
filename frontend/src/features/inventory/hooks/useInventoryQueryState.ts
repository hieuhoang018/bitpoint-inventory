import { useEffect } from "react";
import { useSearchParams } from "react-router";
import type { InventoryQuery } from "@/app/routing/navigation.contract";
import { parseInventoryQuery } from "@/app/routing/inventoryQuery";
import { buildInventorySearchParams } from "./buildInventorySearchParams";

export type InventoryQueryState = InventoryQuery;

/** The route scope wins over any warehouse query parameter. */
export function useInventoryQueryState(fixedWarehouseId?: string) {
  const [searchParams, setSearchParams] = useSearchParams();
  const parsed = parseInventoryQuery(searchParams);
  const state = {
    ...parsed,
    warehouseId: fixedWarehouseId ?? parsed.warehouseId,
  };
  const normalized = buildInventorySearchParams(
    {
      ...state,
      warehouseId: fixedWarehouseId === undefined ? state.warehouseId : null,
    },
    searchParams,
  ).toString();

  useEffect(() => {
    if (normalized !== searchParams.toString()) {
      setSearchParams(normalized, { replace: true, preventScrollReset: true });
    }
  }, [normalized, searchParams, setSearchParams]);

  function update(patch: Partial<InventoryQueryState>, replace = false) {
    const next = buildInventorySearchParams(
      {
        ...state,
        ...patch,
        ...(fixedWarehouseId === undefined ? {} : { warehouseId: null }),
      },
      searchParams,
    );
    if (next.toString() !== searchParams.toString()) {
      setSearchParams(next, { replace, preventScrollReset: true });
    }
  }

  return { ...state, update };
}
