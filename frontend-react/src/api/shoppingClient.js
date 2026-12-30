import { unwrap } from "./client.js";
import { createRequests } from "./http.js";
import { ShoppingApi } from "./mealie/user/group-shopping-lists.ts";

/** Gives up after 10 seconds: without a connection to the server a request could hang for minutes. */
export const shopping = new ShoppingApi(createRequests({ timeout: 10_000 }));

/** The list as the server knows it, without the waiting changes. */
export const listOptions = listId => ({
  queryKey: ["shopping", "list", listId],
  queryFn: () => unwrap(shopping.lists.getOne(listId)),
  networkMode: "always",
});
