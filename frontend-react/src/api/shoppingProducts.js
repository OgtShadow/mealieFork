import { locale } from "../i18n/i18n.js";
import { loadCatalog } from "../lib/catalog.js";
import { findFood, guessLabelId, readProduct } from "../lib/shoppingProducts.js";
import { unwrap } from "./client.js";
import { FoodAPI } from "./mealie/user/recipe-foods.ts";
import { UnitAPI } from "./mealie/user/recipe-units.ts";
import { foods, units } from "./resource.js";
import { shoppingRequests } from "./shoppingClient.js";

const STALE_MS = 60_000;
const BY_NAME = { orderBy: "name", orderDirection: "asc" };
// With the short timeout of the shopping list, because the next changes wait for the answer
const foodApi = new FoodAPI(shoppingRequests);
const unitApi = new UnitAPI(shoppingRequests);

const load = async (client, { queryKey }, requests, staleTime = STALE_MS) =>
  (await client.fetchQuery({ queryKey, queryFn: () => unwrap(requests.getAll(1, -1, BY_NAME)), staleTime })).items ?? [];

/** Gives the new food, or undefined when the server refuses it: the user has no right to add foods, or the food is there already. */
async function createFood(client, food) {
  const { data, error } = await foodApi.createOne(food);
  const status = error?.response?.status;
  if (error && !(status >= 400 && status < 500 && ![401, 408, 429].includes(status))) throw error;
  if (!data?.id) return undefined;
  // The next waiting item can be the same product
  client.setQueryData(foods.queryKey, list => list && { ...list, items: [...(list.items ?? []), data] });
  return data;
}

async function findOrCreateFood(client, name) {
  const known = await load(client, foods, foodApi);
  const found = findFood(name, known);
  if (found) return found;
  const language = locale.slice(0, 2);
  // The catalog has the basic form and the plural of what people write in any form
  const basic = findFood(name, (await loadCatalog(language).catch(() => [])).map(({ name: text, plural }) => ({ name: text, pluralName: plural })));
  const food = { name: basic?.name ?? name, pluralName: basic?.pluralName || null, labelId: guessLabelId(name, known, language) };
  return await createFood(client, food) ?? findFood(name, await load(client, foods, foodApi, 0));
}

/**
 * Changes of an item can have a food without an id: { name: "2 kg ziemniaków" }, as the user wrote it. This gives the changes
 * with a food, an amount and a note that the server knows. Without the right to add foods a new product stays a note.
 */
export async function resolveProduct(client, changes) {
  const text = changes?.food && !changes.food.id ? changes.food.name : null;
  if (!text) return changes;
  const product = readProduct(text, /\d/.test(text) ? await load(client, units, unitApi) : []);
  const food = await findOrCreateFood(client, product.name);
  if (!food) return { ...changes, food: null, foodId: null, note: [text, changes.note].filter(Boolean).join(", ") };
  return {
    ...changes,
    food,
    foodId: food.id,
    ...("labelId" in changes ? {} : { labelId: food.labelId ?? null, label: food.label ?? null }),
    // An amount that the user set in its own field is more important
    ...(product.quantity && !changes.quantity ? { quantity: product.quantity, unit: product.unit, unitId: product.unit?.id ?? null } : {}),
    ...(product.note ? { note: [product.note, changes.note].filter(Boolean).join(", ") } : {}),
  };
}
