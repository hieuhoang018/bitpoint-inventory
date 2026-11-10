import { useQuery } from "@tanstack/react-query";
import { getWarehouses } from "@/shared/api/warehouse.api";
import { warehouseKeys } from "./warehouse.keys";

export function useWarehouses() {
    return useQuery({
        queryKey: warehouseKeys.list,
        queryFn: getWarehouses,

        staleTime: 30_000,
        gcTime: 300_000,

        retry: false,
        networkMode: "always",

        refetchOnWindowFocus: false,
        refetchOnMount: true,
        refetchOnReconnect: true
    });
}