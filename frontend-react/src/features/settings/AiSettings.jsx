import { Button, Modal, Text } from "@mantine/core";
import { useState } from "react";
import { useAiProvider, useDeleteAiProvider, useSaveAiProvider, useSaveAiSettings, useTestAiProvider } from "../../api/settings.js";
import { t } from "../../i18n/i18n.js";
import { ConfirmDialog } from "../../ui/ConfirmDialog.jsx";
import { ErrorText } from "../../ui/ErrorText.jsx";
import { FieldsForm } from "../../ui/FieldsForm.jsx";
import { PageState } from "../../ui/PageState.jsx";
import { RowMenu } from "../../ui/RowMenu.jsx";
import { Section } from "../../shared/SettingsLayout.jsx";
import classes from "../../shared/Settings.module.css";

const NEW = { name: "", model: "", baseUrl: "", timeout: 300 };

/** The AI services of the group. They read recipes from photos and texts. */
export function AiSettings({ settings }) {
  const { providers } = settings;
  const [edited, setEdited] = useState(null);
  const [removed, setRemoved] = useState(null);
  const save = useSaveAiSettings();
  const remove = useDeleteAiProvider();
  const options = providers.map(({ id, name }) => ({ value: id, label: name }));
  return (
    <Section title={t("home.ai.title")} text={t("home.ai.text")}>
      <ul className={classes.rows}>
        {providers.map(({ id, name }) => (
          <li key={id} className={classes.row}>
            {name}
            <RowMenu name={name} actions={[[t("general.edit"), () => setEdited({ id })]]} onRemove={() => setRemoved({ id, name })} />
          </li>
        ))}
      </ul>
      <Button variant="outline" onClick={() => setEdited(NEW)}>{t("home.ai.add")}</Button>
      {providers.length > 0 ? (
        <FieldsForm
          // The choices change with the services
          key={providers.map(({ id }) => id).join()}
          guard
          initial={settings}
          save={{ ...save, mutate: ({ defaultProviderId, audioProviderId, imageProviderId, enrichNonAiImports }, callbacks) => save.mutate({ defaultProviderId, audioProviderId, imageProviderId, enrichNonAiImports }, callbacks) }}
          submitVariant="outline"
          fields={[
            { name: "defaultProviderId", type: "select", label: t("home.ai.for-text"), hint: t("home.ai.for-text-hint"), options },
            { name: "imageProviderId", type: "select", label: t("home.ai.for-images"), options },
            { name: "audioProviderId", type: "select", label: t("home.ai.for-video"), options },
            { name: "enrichNonAiImports", type: "switch", label: t("home.ai.enrich"), hint: t("home.ai.enrich-hint") },
          ]}
        />
      ) : null}
      <Modal opened={!!edited} onClose={() => setEdited(null)} title={t(edited?.id ? "home.ai.edit" : "home.ai.add")} closeButtonProps={{ "aria-label": t("general.close") }}>
        {edited?.id ? <SavedProvider id={edited.id} onSaved={() => setEdited(null)} /> : edited ? <ProviderForm provider={NEW} onSaved={() => setEdited(null)} /> : null}
      </Modal>
      <ConfirmDialog
        opened={!!removed}
        title={t("home.crud.delete-title", { name: removed?.name ?? "" })}
        text={t("home.ai.delete-text")}
        action={t("general.delete")}
        loading={remove.isPending}
        error={remove.isError ? t("home.crud.delete-failed") : null}
        onConfirm={() => remove.mutate(removed.id, { onSuccess: () => setRemoved(null) })}
        onClose={() => setRemoved(null)}
      />
    </Section>
  );
}

function SavedProvider({ id, onSaved }) {
  return <PageState query={useAiProvider(id)}>{provider => <ProviderForm provider={provider} onSaved={onSaved} />}</PageState>;
}

function ProviderForm({ provider, onSaved }) {
  const save = useSaveAiProvider();
  const test = useTestAiProvider();
  // The server keeps the key and the hidden headers when the form does not change them
  const toProvider = ({ name, model, apiKey, baseUrl, timeout }) => ({
    ...(provider.id ? { id: provider.id, requestHeaders: provider.requestHeaders, requestParams: provider.requestParams } : {}),
    name, model, baseUrl: baseUrl || null, timeout: Number(timeout) || 300, ...(apiKey ? { apiKey } : {}),
  });
  return (
    <FieldsForm
      initial={{ ...provider, apiKey: "" }}
      save={{ ...save, mutate: (values, options) => save.mutate(toProvider(values), options) }}
      error={t("home.ai.save-failed")}
      onSaved={onSaved}
      fields={({ baseUrl }) => {
        const moved = provider.id && (baseUrl || "") !== (provider.baseUrl ?? "");
        return [
          { name: "name", label: t("general.name"), required: true },
          { name: "model", label: t("home.ai.model"), required: true },
          { name: "baseUrl", type: "url", label: t("home.ai.address"), hint: t("home.ai.address-hint") },
          { name: "apiKey", type: "password", label: t("home.ai.key"), hint: t(provider.id && !moved ? "home.ai.key-keep" : "home.ai.key-hint"), required: !provider.id || moved, autoComplete: "new-password" },
          { name: "timeout", type: "number", label: t("home.ai.timeout"), required: true },
        ];
      }}
      actions={values => (
        <>
          <Button variant="outline" loading={test.isPending} onClick={() => test.mutate(toProvider(values))}>{t("home.ai.test")}</Button>
          <Text role="status">{test.data?.success ? t(test.data.supportsImages ? "home.ai.works-images" : "home.ai.works") : null}</Text>
          {test.isError || test.data?.success === false ? <ErrorText>{test.data?.message || t("home.ai.test-failed")}</ErrorText> : null}
        </>
      )}
    />
  );
}
