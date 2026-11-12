import { deleteItem } from "@/shared/api/details.api";
import { itemKeys } from "../item.keys";
import { useQueryClient, useMutation } from "@tanstack/react-query";

export function useCreateItem() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (id: string) => deleteItem(id),

        onSuccess: async (_data, id) => {
            await Promise.all([
                queryClient.invalidateQueries({
                    queryKey:itemKeys.all,
                }),
                /* 
                queryClient.invalidateQueries({
                    queryKey: inventoryKeys.all
                })*/
            ])

            queryClient.removeQueries({
                queryKey: itemKeys.detail(id),
                exact: true
            });
        }
    });
}