import { unwrap } from "./client.js";
import { createRequests } from "./http.js";
import { ShoppingApi } from "./mealie/user/group-shopping-lists.ts";

/** Gives up after 10 seconds: without a connection to the server a request could hang for minutes. */
export const shoppingRequests = createRequests({ timeout: 10_000 });
/** An AI needs more time to answer. */
export const aiRequests = createRequests({ timeout: 30_000 });
export const shopping = new ShoppingApi(shoppingRequests);

export const CATEGORIES_URL = "/api/households/shopping/categories";
/** The user's own categories as the server knows them, without the waiting corrections. */
export const categoriesOptions = {
  queryKey: ["shopping", "categories"],
  queryFn: () => unwrap(shoppingRequests.get(CATEGORIES_URL)),
};

/** The list as the server knows it, without the waiting changes. */
export const listOptions = listId => ({
  queryKey: ["shopping", "list", listId],
  queryFn: () => unwrap(shopping.lists.getOne(listId)),
});
