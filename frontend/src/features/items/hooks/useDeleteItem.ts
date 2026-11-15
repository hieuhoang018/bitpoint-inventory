import { deleteItem } from "@/shared/api/details.api";
import { useQueryClient, useMutation } from "@tanstack/react-query";

export function useDeleteItem() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => deleteItem(id),

    onSuccess: async () => {
      // Refresh all inventory lists and searches.
      await queryClient.invalidateQueries({
        queryKey: ["items", "list"],
      });

      await queryClient.invalidateQueries({
        queryKey: ["items", "search"],
      });
    },
  });
}
