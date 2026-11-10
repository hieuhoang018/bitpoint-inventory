import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { warehouseKeys } from "../warehouse.keys";
import {
    getWarehouse,
    getWarehouses,
    createWarehouse,
    updateWarehouse,
    deleteWarehouse
} from "@/shared/api/warehouse.api";
import { WarehouseView } from "@/shared/model/views";
import { WarehouseApiError } from "../api/warehouseApi";

const warehouseQueryOptions = {
    staleTime: 30_000,
    gcTime: 300_000,
    retry: false,
    networkMode: "always",
    refetchOnWindowFocus: false,
    refetchOnMount: true,
    refetchOnReconnect: true
} as const;

export function useWarehouse(id: string) {
    return useQuery<WarehouseView, WarehouseApiError>({
        queryKey: warehouseKeys.detail(id),
        queryFn: () => getWarehouse(id),
        enabled: !!id,
        ...warehouseQueryOptions
    });
}

export function useWarehouses() {
    return useQuery<readonly WarehouseView[], WarehouseApiError>({
        queryKey: warehouseKeys.list,
        queryFn: getWarehouses,
        ...warehouseQueryOptions
    });
}

export function useCreateWarehouse() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: createWarehouse,

        onSuccess: () => {
            queryClient.invalidateQueries({
                queryKey: warehouseKeys.all
            });
        }
    });
}

export function useUpdateWarehouse() {
    const queryClient = useQueryClient();

    return useMutation<
            WarehouseView,
            Error,
            {
                id: string;
                values: unknown;
            }
        >({
        mutationFn: ({
            id,
            values,
        }: {
            id: string;
            values: unknown;
        }) => updateWarehouse(id, values),

        onSuccess: (_, variables) => {
            queryClient.invalidateQueries({
                queryKey: warehouseKeys.all
            });

            queryClient.invalidateQueries({
                queryKey: warehouseKeys.detail(variables.id)
            });
        }
    });
}

export function useDeleteWarehouse() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: deleteWarehouse,

        onSuccess: () => {
            queryClient.invalidateQueries({
                queryKey: warehouseKeys.all,
            });
        }
    });
}