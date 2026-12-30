import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api, unwrap } from "./client.js";

const ITEMS = ["shopping", "items"];

export const useShoppingItems = () => useQuery({ queryKey: ITEMS, queryFn: () => unwrap(api.shopping.getItems()) });

/** Shows the change at once and takes it back when the server refuses it. */
export function useCheckItem() {
  const client = useQueryClient();
  const patch = (id, checked) =>
    client.setQueryData(ITEMS, items => items?.map(item => (item.id === id ? { ...item, checked } : item)));

  return useMutation({
    mutationKey: ["shopping", "check"],
    mutationFn: ({ id, checked }) => unwrap(api.shopping.setChecked(id, checked)),
    onMutate: async ({ id, checked }) => {
      await client.cancelQueries({ queryKey: ITEMS });
      patch(id, checked);
    },
    onError: (_, { id, checked }) => patch(id, !checked),
    // While other changes are on their way, a refetch would bring back their old state
    onSettled: () => {
      if (client.isMutating({ mutationKey: ["shopping", "check"] }) === 1) client.invalidateQueries({ queryKey: ITEMS });
    },
  });
}

export function useAddItems() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: ingredients => unwrap(api.shopping.addItems(ingredients)),
    onSuccess: () => client.invalidateQueries({ queryKey: ITEMS }),
  });
}
