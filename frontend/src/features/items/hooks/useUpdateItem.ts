import { updateItem } from "@/shared/api/details.api";
import { useQueryClient, useMutation } from "@tanstack/react-query";
import { itemKeys } from "../item.keys";

export function useUpdateItem() {
    const client = useQueryClient();

    return useMutation({
        mutationFn: ({ id, values }: { id: string; values: unknown }) => 
            updateItem(id,values),
        retry: false,
        networkMode: "always",
        onSuccess: async () => {
            await client.invalidateQueries(
                { queryKey: itemKeys.all },
                { throwOnError: true }
            ).catch(
                () => {}
            );
        }
    });
}