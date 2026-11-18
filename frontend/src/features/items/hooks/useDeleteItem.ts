import { deleteItem } from "@/shared/api/item.api";
import { useQueryClient, useMutation } from "@tanstack/react-query";
import { itemKeys } from "../item.keys";

export function useDeleteItem() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => deleteItem(id),

    onSuccess: async (_data, id) => {
      // Refresh all inventory lists and searches.
      await queryClient.invalidateQueries({
        queryKey: ["items", "list"],
      });

      await queryClient.invalidateQueries({
        queryKey: ["items", "search"],
      });

      // Mark the deleted item's details stale without refetching the open
      // dialog (that would 404); reopening it, e.g. via Back, reads fresh data.
      await queryClient.invalidateQueries({
        queryKey: itemKeys.detail(id),
        refetchType: "none",
      });
    },
  });
}
