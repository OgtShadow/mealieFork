import { Button, Select, Stack, Text, Textarea } from "@mantine/core";
import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router";
import { useCategorySet, useForgetCategories, useProducts, useRememberCategory } from "../../api/shoppingCategories.js";
import { locale, t } from "../../i18n/i18n.js";
import { editContents, productName } from "../../lib/shoppingCategories.js";
import { SettingsLayout } from "../../shared/SettingsLayout.jsx";
import { ErrorText } from "../../ui/ErrorText.jsx";
import { Message, PageState } from "../../ui/PageState.jsx";
import { useUnsaved } from "../../ui/unsaved.js";

const CATEGORIES = "/user/shopping-categories";
const NAMES = 10;
const namesOf = items => items.slice(0, NAMES).map(productName).join(", ") + (items.length > NAMES ? "…" : "");

/** All products of one own category as text, so people can add and remove many at once. */
export function ContentsPage() {
  const { categoryId } = useParams();
  const query = useCategorySet();
  const products = useProducts();
  const category = query.data?.categories.find(({ id }) => id === categoryId);
  return (
    <SettingsLayout title={category?.name ?? t("home.shopping.contents")} text={t("home.shopping.contents-text")} back={{ to: CATEGORIES, name: t("home.shopping.my-categories") }}>
      <PageState query={query}>
        {set => (category ? (
          <PageState query={products}>
            {known => <ContentsForm key={categoryId} categoryId={categoryId} set={set} products={known} />}
          </PageState>
        ) : (
          <Message
            title={t("home.shopping.contents-gone")}
            text={t("home.shopping.contents-gone-text")}
            action={<Button component={Link} to={CATEGORIES}>{t("home.shopping.my-categories")}</Button>}
          />
        ))}
      </PageState>
    </SettingsLayout>
  );
}

function ContentsForm({ categoryId, set, products }) {
  // A copy, because the data refreshes itself while people write
  const [start] = useState(() => ({ set, products }));
  const [startText] = useState(() => products.filter(({ category }) => category?.id === categoryId).map(({ name }) => name).join("\n"));
  const [text, setText] = useState(startText);
  const [targetId, setTargetId] = useState(null);
  const [checked, setChecked] = useState(false);
  const navigate = useNavigate();
  const remember = useRememberCategory();
  const forget = useForgetCategories();
  const release = useUnsaved(text !== startText);

  const { added, removed, homeless, forget: ruleIds, remember: corrections } = editContents(text, { ...start, categoryId, targetId, language: locale.slice(0, 2) });
  const others = start.set.categories.filter(({ id }) => id !== categoryId);
  const homelessNames = namesOf(homeless.map(({ item }) => item));
  const targetMissing = homeless.length > 0 && others.length > 0 && !targetId;

  const finish = () => {
    corrections.forEach(([item, id]) => remember(item, id));
    release();
    navigate(CATEGORIES);
  };
  const submit = (event) => {
    event.preventDefault();
    setChecked(true);
    if (targetMissing) return;
    // The corrections wait on the device, but the server must forget first
    if (ruleIds.length > 0) forget.mutate(ruleIds, { onSuccess: finish });
    else finish();
  };

  return (
    <form onSubmit={submit}>
      <Stack gap="md" align="flex-start">
        <Textarea label={t("home.shopping.contents")} value={text} onChange={event => setText(event.currentTarget.value)} autosize minRows={6} maxRows={16} w="100%" />
        <div role="status">
          {added.length > 0 ? <Text>{t("home.shopping.contents-added", { n: added.length, names: namesOf(added) })}</Text> : null}
          {removed.length > 0 ? <Text>{t("home.shopping.contents-removed", { n: removed.length, names: namesOf(removed.map(({ item }) => item)) })}</Text> : null}
          {homeless.length > 0 && others.length === 0 ? <Text>{t("home.shopping.contents-only-one", { names: homelessNames })}</Text> : null}
        </div>
        {homeless.length > 0 && others.length > 0 ? (
          <Select
            label={t("home.shopping.contents-target")}
            description={t("home.shopping.contents-target-hint", { names: homelessNames })}
            data={others.map(({ id, name }) => ({ value: id, label: name }))}
            value={targetId}
            onChange={setTargetId}
            error={checked && targetMissing ? t("home.shopping.contents-target-missing") : null}
            allowDeselect={false}
            w="100%"
          />
        ) : null}
        {forget.isError ? <ErrorText>{t("home.shopping.needs-connection")}</ErrorText> : null}
        <Button type="submit" loading={forget.isPending}>{t("general.save")}</Button>
      </Stack>
    </form>
  );
}
