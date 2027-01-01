import { Checkbox, Stack, Text } from "@mantine/core";
import { useLocalStorage } from "@mantine/hooks";
import { useNavigate } from "react-router";
import { editRecipePath, recipePath } from "../../../api/paths.js";
import { useSource } from "../../../api/source.js";
import { t } from "../../../i18n/i18n.js";
import { ErrorText } from "../../../ui/ErrorText.jsx";

const TEXTS = {
  tags: "home.import.with-tags",
  categories: "home.import.with-categories",
  translate: "home.import.translate",
  organizers: "home.import.organizers",
  edit: "home.import.then-edit",
  parse: "home.import.then-parse",
};

/** What to do during and after an import. This device remembers it. */
export function useImportOptions() {
  const [options, setOptions] = useLocalStorage({ key: "mealie.import", defaultValue: {}, getInitialValueInEffect: false });
  const { groupSlug } = useSource();
  const navigate = useNavigate();
  return {
    options,
    change: (name, value) => setOptions(current => ({ ...current, [name]: value })),
    openEditor: slug => navigate(editRecipePath(groupSlug, slug), { replace: true }),
    /** The form is replaced, so "back" does not import the same recipe again */
    open: slug => navigate(options.edit || options.parse ? editRecipePath(groupSlug, slug, options.parse) : recipePath(groupSlug, slug), { replace: true }),
  };
}

export function ImportOptions({ names, options, onChange }) {
  return (
    <Stack gap={0}>
      {names.map(name => (
        <Checkbox
          key={name}
          label={t(TEXTS[name])}
          checked={!!options[name]}
          onChange={event => onChange(name, event.currentTarget.checked)}
          styles={{ body: { alignItems: "center" }, label: { paddingBlock: "var(--space-3)" } }}
        />
      ))}
    </Stack>
  );
}

/** An import can take a minute, so it tells what the server is doing. */
export function ImportState({ query, error }) {
  return (
    <>
      <Text role="status">{query.isPending ? query.progress || t("home.import.working") : null}</Text>
      {query.isError ? <ErrorText>{t(error)}</ErrorText> : null}
    </>
  );
}
