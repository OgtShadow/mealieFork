import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api, unwrap } from "./client.js";
import { fillAddress, shareTimes } from "../lib/recipeAction.js";
import { http } from "./http.js";
import { sharedRecipePath } from "./paths.js";
import { useUser } from "./user.js";

/** A mutation that makes some data old. `keys` are the first parts of the query keys. */
export function useChange(mutationFn, ...keys) {
  const client = useQueryClient();
  return useMutation({ mutationFn, onSuccess: () => Promise.all(keys.map(key => client.invalidateQueries({ queryKey: [key] }))) });
}

export function useSaveProfile() {
  const user = useUser();
  return useChange(({ username, fullName, email, advanced }) => unwrap(api.users.updateOne(user.id, {
    id: user.id, authMethod: user.authMethod, admin: user.admin, group: user.group, household: user.household, showAnnouncements: user.showAnnouncements,
    canInvite: user.canInvite, canManage: user.canManage, canManageHousehold: user.canManageHousehold, canOrganize: user.canOrganize,
    username, fullName, advanced, email: email || null,
  })), "user", "household");
}

export const useChangePassword = () => useMutation({ mutationFn: ({ current, next }) => unwrap(api.users.changePassword({ currentPassword: current, newPassword: next })) });

export const useCreateToken = () => useChange(({ name }) => unwrap(api.users.createAPIToken({ name })), "user");
export const useDeleteToken = () => useChange(id => unwrap(api.users.deleteAPIToken(id)), "user");

export const useSaveHousehold = () => useChange(preferences => unwrap(api.households.setPreferences(preferences)), "household");
export const useSaveGroup = () => useChange(preferences => unwrap(api.groups.setPreferences(preferences)), "group");

/** The people of the household with their rights. Only for managers. */
export const useMemberRights = () => useQuery({ queryKey: ["household", "rights"], queryFn: () => unwrap(api.households.fetchMembers()), select: data => data.items });
export const useSaveRights = () => useChange(rights => unwrap(api.households.setMemberPermissions(rights)), "household", "user");

export const useTestWebhook = () => useMutation({ mutationFn: id => unwrap(api.groupWebhooks.testOne(id)) });
export const useTestNotifier = () => useMutation({ mutationFn: id => unwrap(api.groupEventNotifier.test(id)) });

export const useSaveAiSettings = () => useChange(settings => unwrap(api.groups.setAIProviderSettings(settings)), "group");
export const useAiProvider = id => useQuery({ queryKey: ["ai-provider", id], queryFn: () => unwrap(api.aiProviders.getOne(id)), enabled: !!id, staleTime: 0 });
export const useSaveAiProvider = () => useChange(({ id, ...provider }) => unwrap(id ? api.aiProviders.updateOne(id, provider) : api.aiProviders.createOne(provider)), "group", "ai-provider");
export const useDeleteAiProvider = () => useChange(id => unwrap(api.aiProviders.deleteOne(id)), "group");
export const useTestAiProvider = () => useMutation({ mutationFn: ({ id, ...provider }) => unwrap(id ? api.aiProviders.testSavedOne(id, provider) : api.aiProviders.testOne(provider)) });

/** The texts that Mealie sends to the AI service, with the changes of the group */
export const useAiPrompts = () => useQuery({ queryKey: ["ai-prompts"], queryFn: () => unwrap(api.aiProviders.getPrompts()) });
/** Without a text, or with the mode "default", Mealie's own prompt comes back. The prompt "global" goes with all tasks. */
export const useSaveAiPrompt = () => useChange(({ name, mode, content }) =>
  unwrap(mode === "default" || !content ? api.aiProviders.deletePrompt(name) : api.aiProviders.updatePrompt(name, { mode, content })), "ai-prompts");

export const useReports = category =>
  useQuery({
    queryKey: ["reports", category],
    queryFn: () => unwrap(api.groupReports.getAll(category)),
    refetchInterval: ({ state }) => (state.data?.some(({ status }) => status === "in-progress") ? 3000 : false),
  });
export const useReport = id => useQuery({ queryKey: ["reports", "one", id], queryFn: () => unwrap(api.groupReports.getOne(id)) });
export const useMigrate = () => useChange(payload => unwrap(api.groupMigration.startMigration(payload)), "reports", "recipes", "options");

export const useSeed = () => useChange(({ kind, locale }) => unwrap(api.seeders[kind]({ locale })), "options", "labels");

/** The secret part of the calendar address, or null when the calendar is off. */
export const useCalendarToken = () => useQuery({ queryKey: ["calendar"], queryFn: () => unwrap(api.mealplans.getICalToken()), select: data => data?.mealplanIcalToken ?? null });
export const useChangeCalendar = () => useChange(on => unwrap(on ? api.mealplans.createICalToken() : api.mealplans.deleteICalToken()), "calendar");

/** Runs one action for many recipes: { action: "bulkTag", recipes: [slugs], ... } */
export const useBulk = () => useChange(({ action, ...payload }) => unwrap(api.bulk[action](payload)), "recipes", "options", "exports", "mealplan");
export const useExports = () => useQuery({ queryKey: ["exports"], queryFn: () => unwrap(api.bulk.fetchExports()) });
export const usePurgeExports = () => useChange(() => unwrap(api.bulk.purgeExports()), "exports");

/** Saves a file that needs a login. A plain link does not send the token. */
export async function download(url, name) {
  const { data } = await http.get(url, { responseType: "blob" });
  const address = URL.createObjectURL(data);
  Object.assign(document.createElement("a"), { href: address, download: name }).click();
  setTimeout(() => URL.revokeObjectURL(address), 60_000);
}
export const useDownload = () => useMutation({ mutationFn: ({ url, name }) => download(url, name) });

/** Opens a file that the server prepares: first it gives a short-lived token. A backup can be too large for the memory. */
export const useTokenDownload = () => useMutation({
  mutationFn: async (url) => {
    const { data } = await http.get(url);
    window.location.assign(`${import.meta.env.BASE_URL}api/utils/download?token=${encodeURIComponent(data.fileToken)}`);
  },
});

/** Runs an action of the group for a recipe. A link opens in a new tab, and the server sends a "post" action itself. */
export function useRunAction({ recipe, scale }) {
  const user = useUser();
  return useMutation({
    mutationFn: async ({ id, actionType, url }) => {
      if (actionType === "post") return unwrap(api.groupRecipeActions.triggerAction(id, recipe.slug, scale));
      const times = shareTimes(url);
      // The browser blocks a tab that opens after a request, so an empty one opens first
      const tab = times.length > 0 ? window.open("", "_blank") : null;
      try {
        const shared = {};
        for (const seconds of times) {
          const link = await unwrap(api.recipes.share.createOne({ recipeId: recipe.id, expiresAt: new Date(Date.now() + seconds * 1000).toISOString() }));
          shared[seconds] = window.location.origin + import.meta.env.BASE_URL.replace(/\/$/, "") + sharedRecipePath(user.groupSlug, link.id);
        }
        const address = fillAddress(url, { recipe, scale, page: window.location.href, shared });
        if (tab) tab.location.href = address;
        else window.open(address, "_blank");
      }
      catch (error) {
        tab?.close();
        throw error;
      }
    },
  });
}
