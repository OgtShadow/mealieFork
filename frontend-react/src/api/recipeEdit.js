import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { locale } from "../i18n/i18n.js";
import { fromDraft, missingNames } from "../lib/recipeDraft.js";
import { api, unwrap } from "./client.js";
import { useUser } from "./user.js";

const KINDS = ["units", "foods", "categories", "tags", "tools"];
const optionsQuery = kind => ({
  queryKey: ["options", "own", kind],
  queryFn: () => unwrap(api[kind].getAll(1, -1, { orderBy: "name", orderDirection: "asc" })),
});

/** The settings of the household that the recipe belongs to. Only needed for a recipe of another household. */
const useRecipeHousehold = (recipe, enabled) =>
  useQuery({ queryKey: ["household", recipe.householdId], queryFn: () => unwrap(api.households.getOne(recipe.householdId)), enabled });

/** What the user may do with a recipe of the own group. The server checks it again. */
export function useRecipeRights(recipe) {
  const user = useUser();
  const owner = !!user && user.id === recipe.userId;
  const sameGroup = !!user && user.groupId === recipe.groupId;
  const other = sameGroup && !owner && !user.admin && user.householdId !== recipe.householdId;
  const household = useRecipeHousehold(recipe, other);
  const open = !other || household.data?.preferences?.lockRecipeEditsFromOtherHouseholds === false;
  return {
    canEdit: sameGroup && (owner || user.admin || (open && !recipe.settings?.locked)),
    isLoading: other && household.isPending,
    canDelete: sameGroup && (owner || user.admin),
    canLock: owner,
    owner,
  };
}

const SHOWS_RECIPES = ["recipes", "options", "mealplan", "shopping"];

/**
 * Loads everything that shows recipes again: lists, filters, the plan and the shopping lists.
 * `gone` is an address that the server does not know any more, but a page may show it for a moment.
 */
const refresh = (client, gone) => client.invalidateQueries({
  predicate: ({ queryKey }) => SHOWS_RECIPES.includes(queryKey[0]) && !(gone && queryKey[2] === "detail" && queryKey[3] === gone),
});

/**
 * Saves a form from lib/recipeDraft.js. First it creates the foods, units and tags that are new.
 * `onSaved` gets the recipe, which has another address after a change of the name.
 */
export function useSaveRecipe(recipe, onSaved) {
  const client = useQueryClient();
  const user = useUser();
  return useMutation({
    mutationFn: async (draft) => {
      const load = async () => Object.fromEntries(await Promise.all(
        KINDS.map(async kind => [kind, (await client.fetchQuery({ ...optionsQuery(kind), staleTime: 0 })).items])));
      let options = await load();
      const missing = missingNames(draft, options);
      const created = KINDS.flatMap(kind => missing[kind].map(name => [kind, name]));
      // Only some people may add foods, units and tags
      if (created.length > 0 && !user.canOrganize) throw Object.assign(new Error("New names"), { names: created.map(([, name]) => name) });
      for (const [kind, name] of created) await unwrap(api[kind].createOne({ name }));
      if (created.length > 0) options = await load();
      return unwrap(api.recipes.updateOne(recipe.slug, fromDraft(draft, recipe, options, locale)));
    },
    onSuccess: (saved) => {
      client.setQueryData(["recipes", "own", "detail", saved.slug], saved);
      onSaved(saved);
      void refresh(client, saved.slug === recipe.slug ? null : recipe.slug);
    },
  });
}

/** A change of the recipe that shows at once: image, copy and removal */
function useRecipeMutation(mutationFn) {
  const client = useQueryClient();
  return useMutation({ mutationFn, onSuccess: () => refresh(client) });
}

export const useDuplicateRecipe = () => useRecipeMutation(({ slug, name }) => unwrap(api.recipes.duplicateOne(slug, name)));

export function useDeleteRecipe() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: slug => unwrap(api.recipes.deleteOne(slug)),
    onSuccess: (_, slug) => void refresh(client, slug),
  });
}

/** Changes the photo: { file }, { url } or nothing to remove it. */
export const useSaveImage = slug =>
  useRecipeMutation(({ file, url } = {}) => unwrap(
    file ? api.recipes.updateImage(slug, file) : url ? api.recipes.updateImagebyURL(slug, url) : api.recipes.deleteImage(slug)));

/** Uploads a file and gives its asset for the form. The server adds it to the recipe too. */
export const useUploadAsset = slug =>
  useMutation({
    mutationFn: (file) => {
      const dot = file.name.lastIndexOf(".");
      return unwrap(api.recipes.createAsset(slug, { file, name: file.name.slice(0, dot > 0 ? dot : undefined), extension: file.name.slice(dot + 1), icon: "mdi-file" }));
    },
  });

/** Splits texts such as "2 szklanki mąki" into parts. Gives a map from the key of an ingredient to its parts. */
export const useParseIngredients = () =>
  useMutation({
    mutationFn: async ({ parser, items }) => {
      const parsed = await unwrap(api.recipes.parseIngredients(parser, items.map(({ note }) => note)));
      return new Map(parsed.map(({ ingredient }, index) => [items[index].key, ingredient]));
    },
  });
