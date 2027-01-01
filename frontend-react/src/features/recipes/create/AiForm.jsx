import { Button, FileInput, Stack, Text, Textarea, TextInput } from "@mantine/core";
import { useState } from "react";
import { useImportAi } from "../../../api/recipeImport.js";
import { locale, t } from "../../../i18n/i18n.js";
import { isWebAddress } from "../../../lib/webAddress.js";
import { ImportOptions, ImportState, useImportOptions } from "./ImportOptions.jsx";

export function AiForm({ group }) {
  const [url, setUrl] = useState("");
  const [content, setContent] = useState("");
  const [images, setImages] = useState([]);
  const [documents, setDocuments] = useState([]);
  const { options, change, open } = useImportOptions();
  const create = useImportAi();
  const settings = group?.aiProviderSettings;
  if (!group) return null;
  if (!settings?.aiEnabled) return <Text>{t("home.import.ai-off")}</Text>;

  const wrongUrl = url.trim() !== "" && !isWebAddress(url);
  const empty = !url.trim() && !content.trim() && images.length + documents.length === 0;
  const submit = (event) => {
    event.preventDefault();
    if (wrongUrl) return;
    create.mutate({
      url: url.trim(), content: content.trim(), images, documents,
      translateLanguage: options.translate ? locale : null, createNewOrganizers: !!options.organizers,
    }, { onSuccess: open });
  };
  return (
    <form onSubmit={submit} noValidate>
      <Stack gap="md" align="stretch">
        <TextInput label={t("home.import.address")} description={settings.audioProviderEnabled ? t("home.import.ai-video") : null} type="url" value={url} onChange={event => setUrl(event.currentTarget.value)} error={wrongUrl ? t("home.import.address-wrong") : null} />
        <Textarea label={t("home.import.recipe-text")} value={content} onChange={event => setContent(event.currentTarget.value)} autosize minRows={4} maxRows={16} />
        {settings.imageProviderEnabled
          ? <FileInput label={t("home.import.photos")} placeholder={t("home.import.choose-photos")} accept="image/*" multiple clearable value={images} onChange={setImages} />
          : null}
        <FileInput label={t("home.import.documents")} placeholder={t("home.import.choose-file")} multiple clearable value={documents} onChange={setDocuments} />
        <ImportOptions names={["translate", "organizers", "edit", "parse"]} options={options} onChange={change} />
        <Button type="submit" disabled={empty} loading={create.isPending}>{t("home.import.submit")}</Button>
        <ImportState query={create} error="home.import.ai-failed" />
      </Stack>
    </form>
  );
}
