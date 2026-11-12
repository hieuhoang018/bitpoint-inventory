import { createItem } from "@/shared/api/details.api";
import { itemKeys } from "../item.keys";
import { useQueryClient, useMutation } from "@tanstack/react-query";
import type { ItemCreatePayload } from "@/shared/utils/schemas/item.schema";

export function useCreateItem() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (values: ItemCreatePayload) => createItem(values),

        onSuccess: async () => {
            await queryClient.invalidateQueries({
                queryKey: itemKeys.all
            });

            await queryClient.invalidateQueries({
                queryKey: ["collection", "/api/items"]
            });
        }
    });
}