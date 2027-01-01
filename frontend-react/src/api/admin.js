import { useMutation, useQuery } from "@tanstack/react-query";
import { api, unwrap } from "./client.js";
import { http, requests } from "./http.js";
import { AdminAPI } from "./mealie/client-admin.ts";
import { createResource } from "./resource.js";
import { useChange } from "./settings.js";

const admin = new AdminAPI(requests);

export const users = createResource(["admin", "users"], () => admin.users, { changes: ["user", "household", "admin"], params: { orderBy: "username", orderDirection: "asc" } });
export const households = createResource(["admin", "households"], () => admin.households, { changes: ["household", "admin"] });
export const groups = createResource(["admin", "groups"], () => admin.groups, { changes: ["group", "admin"] });

export const useUnlockUsers = () => useChange(() => unwrap(admin.users.unlockAllUsers(true)), "admin");
/** The secret part of an address where a user sets a new password. */
export const useResetToken = () => useMutation({ mutationFn: email => unwrap(admin.users.generatePasswordResetToken({ email })) });

export const useServerInfo = () => useQuery({ queryKey: ["admin", "about"], queryFn: () => unwrap(admin.about.about()) });
export const useServerChecks = () => useQuery({ queryKey: ["admin", "checks"], queryFn: () => unwrap(admin.about.checkApp()) });
export const useStatistics = () => useQuery({ queryKey: ["admin", "statistics"], queryFn: () => unwrap(admin.about.statistics()) });
export const useTestEmail = () => useMutation({
  mutationFn: async ({ email }) => {
    const result = await unwrap(api.email.test({ email }));
    if (!result.success) throw new Error(result.error);
  },
});

export const useBackups = () => useQuery({ queryKey: ["admin", "backups"], queryFn: () => unwrap(admin.backups.getAll()), select: data => data.imports });
export const useCreateBackup = () => useChange(() => unwrap(admin.backups.create()), "admin");
export const useDeleteBackup = () => useChange(name => unwrap(admin.backups.delete(encodeURIComponent(name))), "admin");
export const useRestoreBackup = () => useMutation({ mutationFn: name => unwrap(admin.backups.restore(encodeURIComponent(name))) });
export const useUploadBackup = () => useChange((file) => {
  const form = new FormData();
  form.append("archive", file);
  return http.post("/api/admin/backups/upload", form);
}, "admin");

export const useStorage = () => useQuery({
  queryKey: ["admin", "storage"],
  queryFn: async () => {
    const [summary, details] = await Promise.all([unwrap(admin.maintenance.getInfo()), unwrap(admin.maintenance.getStorageDetails())]);
    return { ...summary, ...details };
  },
});
/** `kind` is "cleanTemp", "cleanImages" or "cleanRecipeFolders" */
export const useClean = () => useChange(kind => unwrap(admin.maintenance[kind]()), "admin");

// The setup changes this password, which everybody knows. See also FIRST_EMAIL.
const FIRST_PASSWORD = "MyPassword";

/** The first setup. The new password is the last step, because it ends the session. Every step can run again. */
export const useSetup = user => useMutation({
  mutationFn: async ({ fullName, username, email, password, firstDayOfWeek, publicRecipes, seed, locale }) => {
    await unwrap(api.users.updateOne(user.id, { ...user, fullName, username, email }));
    const { preferences } = await unwrap(api.households.getCurrentUserHousehold());
    await unwrap(api.households.setPreferences({ ...preferences, firstDayOfWeek: Number(firstDayOfWeek), privateHousehold: !publicRecipes, recipePublic: publicRecipes }));
    const group = await unwrap(api.groups.getCurrentUserGroup());
    await unwrap(api.groups.setPreferences({ ...group.preferences, privateGroup: !publicRecipes }));
    if (seed) {
      await unwrap(api.seeders.foods({ locale }));
      await unwrap(api.seeders.units({ locale }));
    }
    await unwrap(api.users.changePassword({ currentPassword: FIRST_PASSWORD, newPassword: password }));
  },
});
