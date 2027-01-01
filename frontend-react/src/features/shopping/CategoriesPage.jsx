import { Button, Group, Modal, Select, Stack, Text } from "@mantine/core";
import { useState } from "react";
import { useMembers } from "../../api/household.js";
import { ownCategories, useCopyCategories, useProducts } from "../../api/shoppingCategories.js";
import { useUser } from "../../api/user.js";
import { t } from "../../i18n/i18n.js";
import { DEPARTMENTS } from "../../lib/departments.js";
import { SettingsLayout } from "../../shared/SettingsLayout.jsx";
import { ConfirmDialog } from "../../ui/ConfirmDialog.jsx";
import { CrudList } from "../../ui/CrudList.jsx";
import { ErrorText } from "../../ui/ErrorText.jsx";
import { PageState } from "../../ui/PageState.jsx";
import { AiKeySection } from "./AiKeySection.jsx";
import { OrderDialog } from "./OrderDialog.jsx";
import { StartCategories } from "./StartCategories.jsx";

// The color of a new category is data that people change, not a part of the look. token-check-ignore
const BLANK = { name: "", color: "#2F6B4A", department: null }; // token-check-ignore

const departmentName = department => t(`home.shopping.departments.${department}`);
const fields = () => [
  { name: "name", label: t("home.shopping.category-name"), required: true, check: value => (value.trim().length > 100 ? "home.shopping.category-name-long" : null) },
  { name: "color", type: "color", label: t("home.shopping.category-color"), required: true, check: value => (/^#[\da-f]{6}$/i.test(value.trim()) ? null : "home.shopping.category-color-wrong") },
  {
    name: "department",
    type: "select",
    label: t("home.shopping.category-department"),
    hint: t("home.shopping.category-department-hint"),
    options: Object.keys(DEPARTMENTS.en).map(department => ({ value: department, label: departmentName(department) })),
  },
];

/** The user's own categories for the shopping lists. */
export function CategoriesPage() {
  const { data: categories } = ownCategories.useAll();
  const { data: products } = useProducts();
  const [dialog, setDialog] = useState(null);
  const close = () => setDialog(null);
  const isOwn = categories?.length > 0;

  return (
    <SettingsLayout title={t("home.shopping.my-categories")} text={t("home.shopping.my-categories-text")}>
      <CrudList
        resource={ownCategories}
        fields={fields()}
        blank={BLANK}
        color={category => category.color}
        linkTo={({ id }) => `/user/shopping-categories/${id}`}
        meta={({ id, name, department }) => [
          // People often rename a category, so its department is not always clear
          department && departmentName(department) !== name ? departmentName(department) : null,
          products ? t("home.shopping.category-size", products.filter(({ category }) => category?.id === id).length) : null,
        ].filter(Boolean).join(" · ")}
        texts={{
          add: t("home.shopping.category-add"),
          edit: t("home.shopping.category-edit"),
          empty: t("home.shopping.no-categories"),
          delete: t("home.shopping.category-delete-text"),
          refused: t("home.recipe.save-failed"),
        }}
        extra={(
          <>
            {categories?.length > 1 ? <Button variant="outline" onClick={() => setDialog("order")}>{t("home.shopping.order-categories")}</Button> : null}
            {categories?.length === 0 ? <Button variant="outline" onClick={() => setDialog("start")}>{t("home.shopping.start-departments")}</Button> : null}
          </>
        )}
      />
      {categories ? (
        <Group gap="sm">
          <Button variant="outline" onClick={() => setDialog("copy")}>{t("home.shopping.copy-categories")}</Button>
          {isOwn ? <Button variant="outline" color="danger" onClick={() => setDialog("off")}>{t("home.shopping.turn-off")}</Button> : null}
        </Group>
      ) : null}
      {categories ? <AiKeySection /> : null}
      <OrderDialog what={dialog === "order" ? "categories" : null} onClose={close} />
      <StartCategories opened={dialog === "start"} onClose={close} />
      <Modal opened={dialog === "copy"} onClose={close} title={t("home.shopping.copy-categories")} closeButtonProps={{ "aria-label": t("general.close") }}>
        {dialog === "copy" ? <CopyForm replaces={isOwn} onDone={close} /> : null}
      </Modal>
      <TurnOffDialog categories={categories ?? []} opened={dialog === "off"} onClose={close} />
    </SettingsLayout>
  );
}

function CopyForm({ replaces, onDone }) {
  const user = useUser();
  const members = useMembers();
  const [userId, setUserId] = useState(null);
  const copy = useCopyCategories();
  const submit = (event) => {
    event.preventDefault();
    copy.mutate(userId, { onSuccess: onDone });
  };
  return (
    <PageState query={members} skeleton={<div />}>
      {(people) => {
        const others = people.filter(({ id }) => id !== user.id);
        if (others.length === 0) return <Text>{t("home.shopping.copy-categories-alone")}</Text>;
        return (
          <form onSubmit={submit}>
            <Stack gap="md">
              <Text>{t("home.shopping.copy-categories-text")}</Text>
              {replaces ? <Text fw="bold">{t("home.shopping.copy-categories-warning")}</Text> : null}
              <Select
                label={t("home.shopping.copy-person")}
                data={others.map(({ id, fullName, username }) => ({ value: id, label: fullName || username }))}
                value={userId}
                onChange={(id) => {
                  copy.reset();
                  setUserId(id);
                }}
                allowDeselect={false}
              />
              {copy.isError ? <ErrorText>{t(copy.error.response?.status === 404 ? "home.shopping.copy-categories-none" : "home.shopping.needs-connection")}</ErrorText> : null}
              <Group justify="flex-end" gap="sm">
                <Button variant="outline" onClick={onDone}>{t("general.cancel")}</Button>
                <Button type="submit" color={replaces ? "danger" : undefined} disabled={!userId} loading={copy.isPending}>{t("home.shopping.copy-action")}</Button>
              </Group>
            </Stack>
          </form>
        );
      }}
    </PageState>
  );
}

function TurnOffDialog({ categories, opened, onClose }) {
  const remove = ownCategories.useRemove();
  return (
    <ConfirmDialog
      opened={opened}
      title={t("home.shopping.turn-off")}
      text={t("home.shopping.turn-off-text")}
      action={t("home.shopping.turn-off")}
      loading={remove.isPending}
      error={remove.isError ? t("home.shopping.needs-connection") : null}
      onConfirm={() => remove.mutate(categories.map(({ id }) => id), { onSuccess: onClose })}
      onClose={() => {
        remove.reset();
        onClose();
      }}
    />
  );
}
