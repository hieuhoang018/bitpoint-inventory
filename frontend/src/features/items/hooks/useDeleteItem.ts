import { deleteItem } from "@/shared/api/details.api";
import { itemKeys } from "../item.keys";
import { useQueryClient, useMutation } from "@tanstack/react-query";

export function useDeleteItem() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (id: string) => deleteItem(id),

        onSuccess: async (_data, id) => {
            // First remove deleted item cached detail
            /*queryClient.removeQueries({
                queryKey: itemKeys.detail(id),
                exact: true
            });*/

            // Refresh all inventory lists and searches.
            await queryClient.invalidateQueries({
                queryKey: ["items", "list"],
            });

            await queryClient.invalidateQueries({
                queryKey: ["items", "search"],
            });
        }
    });
}