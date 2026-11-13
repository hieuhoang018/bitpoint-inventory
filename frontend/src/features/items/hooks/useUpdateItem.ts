import { updateItem } from "@/shared/api/details.api";
import { useQueryClient, useMutation } from "@tanstack/react-query";
import { itemKeys } from "../item.keys";
import { ItemPatchPayload } from "@/shared/utils/schemas/item.schema";

export interface UpdateItemVariables {
    id: string;
    values: ItemPatchPayload;
}

export function useUpdateItem() {
    const client = useQueryClient();

    return useMutation({
        mutationFn: ({ id, values }: UpdateItemVariables) => 
            updateItem(id,values),

        retry: false,
        networkMode: "always",
        
        onSuccess: async () => {
            await Promise.all([
                client.invalidateQueries({
                    queryKey: itemKeys.all
                }),
                client.invalidateQueries({
                    queryKey: ["collection", "/api/items"]
                })
            ]);
        }
    });
}