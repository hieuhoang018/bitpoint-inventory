import { getItem } from "@/shared/api/details.api";
import { itemKeys } from "../item.keys";
import { useQuery } from "@tanstack/react-query";

export function useItem(id: string, enabled = true) {
    return useQuery({
        queryKey: itemKeys.detail(id),
        queryFn: () => getItem(id),

        enabled: Boolean(id) && enabled,

        staleTime: 30_000,
        gcTime: 300_000,

        retry: false,
        networkMode: "always",

        refetchOnWindowFocus: false,
        refetchOnMount: true,
        refetchOnReconnect: true
    });
}