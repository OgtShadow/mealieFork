import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { api, unwrap } from "./client.js";

/** The group of the user with its settings, also for AI. */
export const useGroup = () => useQuery({ queryKey: ["group", "self"], queryFn: () => unwrap(api.groups.getCurrentUserGroup()) });

/** Runs an import and gives the slug of the new recipe. `progress` is what the server is doing now. */
function useImport(run) {
  const client = useQueryClient();
  const [progress, setProgress] = useState("");
  const mutation = useMutation({
    mutationFn: values => unwrap(run(values, setProgress)),
    onSettled: () => setProgress(""),
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: ["recipes"] });
      void client.invalidateQueries({ queryKey: ["options"] });
    },
  });
  return { ...mutation, progress };
}

export const useCreateEmpty = () => useImport(name => api.recipes.createOne({ name }));
export const useImportUrl = () => useImport(({ url, tags, categories }, onProgress) => api.recipes.createOneByUrl(url, tags, categories, onProgress));
export const useImportText = () =>
  useImport(({ data, url, tags, categories }, onProgress) => api.recipes.createOneByHtmlOrJson(data, tags, categories, url || null, onProgress));
export const useImportAi = () => useImport((values, onProgress) => api.recipes.createOneWithAI(values, onProgress));
export const useImportZip = () => useImport(async (file) => {
  const form = new FormData();
  form.append("archive", file);
  return { data: (await api.upload.file("/api/recipes/create/zip", form)).data };
});

const REPORTS = ["reports", "bulk_import"];

/** The past imports of many links. While one runs, it looks again every few seconds. */
export const useImportReports = () =>
  useQuery({
    queryKey: REPORTS,
    queryFn: () => unwrap(api.groupReports.getAll("bulk_import")),
    refetchInterval: ({ state }) => (state.data?.some(({ status }) => status === "in-progress") ? 3000 : false),
  });

export function useImportMany() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: urls => unwrap(api.recipes.createManyByUrl({ imports: urls.map(url => ({ url, categories: [], tags: [] })) })),
    onSuccess: () => Promise.all([REPORTS, ["recipes"]].map(queryKey => client.invalidateQueries({ queryKey }))),
  });
}

export function useDeleteReport() {
  const client = useQueryClient();
  return useMutation({ mutationFn: id => unwrap(api.groupReports.deleteOne(id)), onSuccess: () => client.invalidateQueries({ queryKey: ["reports"] }) });
}
