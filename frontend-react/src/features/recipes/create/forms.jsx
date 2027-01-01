import { Button, FileInput, Stack, Textarea, TextInput } from "@mantine/core";
import { useState } from "react";
import { useSearchParams } from "react-router";
import { useCreateEmpty, useImportText, useImportUrl, useImportZip } from "../../../api/recipeImport.js";
import { t } from "../../../i18n/i18n.js";
import { findWebAddress, isWebAddress } from "../../../lib/webAddress.js";
import { ImportOptions, ImportState, useImportOptions } from "./ImportOptions.jsx";

/** The address from "Share" on a phone or from an old bookmark. Some apps put it inside a text. */
const sharedAddress = params => findWebAddress(params.get("recipe_import_url") ?? "") || findWebAddress(params.get("recipe_import_text") ?? "") || "";

export function UrlForm() {
  const [params] = useSearchParams();
  const [url, setUrl] = useState(() => sharedAddress(params));
  const [checked, setChecked] = useState(false);
  const { options, change, open } = useImportOptions();
  const create = useImportUrl();
  const submit = (event) => {
    event.preventDefault();
    setChecked(true);
    if (isWebAddress(url)) create.mutate({ url: url.trim(), tags: !!options.tags, categories: !!options.categories }, { onSuccess: open });
  };
  return (
    <form onSubmit={submit} noValidate>
      <Stack gap="md" align="stretch">
        <TextInput
          label={t("home.import.address")}
          type="url"
          inputMode="url"
          value={url}
          onChange={event => setUrl(event.currentTarget.value)}
          error={checked && !isWebAddress(url) ? t("home.import.address-wrong") : null}
          autoFocus={!url}
        />
        <ImportOptions names={["tags", "categories", "edit", "parse"]} options={options} onChange={change} />
        <Button type="submit" loading={create.isPending}>{t("home.import.submit")}</Button>
        <ImportState query={create} error="home.import.url-failed" />
      </Stack>
    </form>
  );
}

export function TextForm() {
  const [data, setData] = useState("");
  const [url, setUrl] = useState("");
  const { options, change, open } = useImportOptions();
  const create = useImportText();
  const wrongUrl = url.trim() !== "" && !isWebAddress(url);
  const submit = (event) => {
    event.preventDefault();
    if (!wrongUrl) create.mutate({ data, url: url.trim(), tags: !!options.tags, categories: !!options.categories }, { onSuccess: open });
  };
  return (
    <form onSubmit={submit} noValidate>
      <Stack gap="md" align="stretch">
        <Textarea label={t("home.import.page-text")} value={data} onChange={event => setData(event.currentTarget.value)} autosize minRows={6} maxRows={16} />
        <TextInput label={t("home.import.address-optional")} type="url" value={url} onChange={event => setUrl(event.currentTarget.value)} error={wrongUrl ? t("home.import.address-wrong") : null} />
        <ImportOptions names={["tags", "categories", "edit", "parse"]} options={options} onChange={change} />
        <Button type="submit" disabled={!data.trim()} loading={create.isPending}>{t("home.import.submit")}</Button>
        <ImportState query={create} error="home.import.html-failed" />
      </Stack>
    </form>
  );
}

export function NewForm() {
  const [name, setName] = useState("");
  const [checked, setChecked] = useState(false);
  const { openEditor } = useImportOptions();
  const create = useCreateEmpty();
  const submit = (event) => {
    event.preventDefault();
    setChecked(true);
    if (name.trim()) create.mutate(name.trim(), { onSuccess: openEditor });
  };
  return (
    <form onSubmit={submit}>
      <Stack gap="md" align="stretch">
        <TextInput label={t("recipe.recipe-name")} value={name} onChange={event => setName(event.currentTarget.value)} error={checked && !name.trim() ? t("home.edit.name-missing") : null} autoFocus />
        <Button type="submit" loading={create.isPending}>{t("home.import.create")}</Button>
        <ImportState query={create} error="home.recipe.save-failed" />
      </Stack>
    </form>
  );
}

export function ZipForm() {
  const [file, setFile] = useState(null);
  const { open } = useImportOptions();
  const create = useImportZip();
  const submit = (event) => {
    event.preventDefault();
    create.mutate(file, { onSuccess: open });
  };
  return (
    <form onSubmit={submit}>
      <Stack gap="md" align="stretch">
        <FileInput label={t("home.import.file")} placeholder={t("home.import.choose-file")} accept=".zip" value={file} onChange={setFile} clearable />
        <Button type="submit" disabled={!file} loading={create.isPending}>{t("home.import.submit")}</Button>
        <ImportState query={create} error="home.import.zip-failed" />
      </Stack>
    </form>
  );
}
