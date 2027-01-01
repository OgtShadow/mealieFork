import { Anchor, Button, Group, Modal, Stack, Text } from "@mantine/core";
import { mdiPlus } from "@mdi/js";
import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router";
import { useCookbooks } from "../../api/history.js";
import { cookbookPath } from "../../api/paths.js";
import { useRecipes } from "../../api/recipes.js";
import { cookbooks } from "../../api/resource.js";
import { useDownload } from "../../api/settings.js";
import { useSource } from "../../api/source.js";
import { useUser } from "../../api/user.js";
import { t } from "../../i18n/i18n.js";
import { RecipeResults } from "../../shared/RecipeResults.jsx";
import { RuleFields } from "../../shared/RuleFields.jsx";
import { ConfirmDialog } from "../../ui/ConfirmDialog.jsx";
import { ErrorText } from "../../ui/ErrorText.jsx";
import { FieldsForm } from "../../ui/FieldsForm.jsx";
import { Icon } from "../../ui/Icon.jsx";
import { OrderList } from "../../ui/OrderList.jsx";
import { Message, PageState } from "../../ui/PageState.jsx";
import { PageTitle } from "../../ui/PageTitle.jsx";
import { RowMenu } from "../../ui/RowMenu.jsx";
import classes from "../../shared/Settings.module.css";

const NEW = { name: "", description: "", public: false, queryFilterString: "" };

export function CookbooksPage() {
  const { own, groupSlug } = useSource();
  const user = useUser();
  const [dialog, setDialog] = useState(null);
  const query = useCookbooks();
  const mine = own ? (query.data ?? []).filter(book => book.householdId === user.householdId) : [];
  return (
    <Stack gap="lg" maw="var(--width-text)">
      <PageTitle>{t("cookbook.cookbooks")}</PageTitle>
      <Text>{t("home.cookbooks.text")}</Text>
      {own ? (
        <Group gap="sm">
          <Button leftSection={<Icon path={mdiPlus} />} onClick={() => setDialog("new")}>{t("home.cookbooks.add")}</Button>
          {mine.length > 1 ? <Button variant="subtle" onClick={() => setDialog("order")}>{t("home.edit.reorder")}</Button> : null}
        </Group>
      ) : null}
      <PageState query={query}>
        {books => books.length === 0 ? <Text c="dimmed">{t("home.cookbooks.empty")}</Text> : (
          <ul className={classes.rows}>
            {books.map(book => (
              <li key={book.id}>
                <Anchor className={classes.link} component={Link} to={cookbookPath(groupSlug, book.slug)}>{book.name}</Anchor>
                {book.description ? <Text c="dimmed">{book.description}</Text> : null}
              </li>
            ))}
          </ul>
        )}
      </PageState>
      <Modal opened={dialog === "new"} onClose={() => setDialog(null)} title={t("home.cookbooks.add")} closeButtonProps={{ "aria-label": t("general.close") }}>
        <BookForm book={{ ...NEW, position: mine.length + 1 }} onSaved={() => setDialog(null)} />
      </Modal>
      <Modal opened={dialog === "order"} onClose={() => setDialog(null)} title={t("home.edit.reorder")} closeButtonProps={{ "aria-label": t("general.close") }}>
        <Order books={mine} />
      </Modal>
    </Stack>
  );
}

function BookForm({ book, onSaved, leave }) {
  const save = cookbooks.useSave(leave);
  return (
    <FieldsForm
      initial={book}
      save={save}
      onSaved={onSaved}
      fields={[
        { name: "name", label: t("cookbook.cookbook-name"), required: true },
        { name: "description", type: "textarea", label: t("recipe.description") },
        { name: "queryFilterString", render: ({ value, onChange }) => <RuleFields key="rules" filter={book.queryFilter} text={value} onChange={onChange} /> },
        { name: "public", type: "switch", label: t("cookbook.public-cookbook"), hint: t("cookbook.public-cookbook-description") },
      ]}
    />
  );
}

function Order({ books }) {
  // The new order shows at once, and the server gets one request for each move
  const [order, setOrder] = useState(books);
  const save = cookbooks.useSaveOrder();
  const move = (ids) => {
    const next = ids.map((id, index) => ({ ...order.find(book => book.id === id), position: index + 1 }));
    setOrder(next);
    save.mutate(next, { onError: () => setOrder(books) });
  };
  return (
    <>
      {save.isError ? <ErrorText>{t("home.recipe.save-failed")}</ErrorText> : null}
      <OrderList rows={order} onMove={move} />
    </>
  );
}

export function CookbookPage() {
  const { slug } = useParams();
  return (
    <PageState query={useCookbooks()}>
      {(books) => {
        const book = books.find(item => item.slug === slug || item.id === slug);
        return book ? <Cookbook key={book.id} book={book} /> : <Message title={t("home.cookbooks.missing")} />;
      }}
    </PageState>
  );
}

function Cookbook({ book }) {
  const { own, groupSlug } = useSource();
  const user = useUser();
  const navigate = useNavigate();
  const [dialog, setDialog] = useState(null);
  const recipes = useRecipes({ cookbook: book.id, orderBy: "name", orderDirection: "asc" });
  const remove = cookbooks.useRemove(() => navigate(cookbookPath(groupSlug), { replace: true }));
  const pdf = useDownload();
  const canEdit = own && user.householdId === book.householdId;
  const close = () => setDialog(null);
  const actions = [
    canEdit && [t("general.edit"), () => setDialog("edit")],
    own && [t("home.recipe.pdf"), () => pdf.mutate({ url: `/api/households/cookbooks/${book.id}/pdf`, name: `${book.slug}.pdf` })],
  ].filter(Boolean);
  return (
    <Stack gap="lg">
      <Group gap="sm" wrap="nowrap" justify="space-between" align="flex-start">
        <PageTitle>{book.name}</PageTitle>
        {actions.length > 0 ? <RowMenu name={book.name} actions={actions} onRemove={canEdit ? () => setDialog("delete") : null} /> : null}
      </Group>
      {book.description ? <Text>{book.description}</Text> : null}
      <Text role="status">{pdf.isPending ? t("home.recipe.pdf-wait") : null}</Text>
      {pdf.isError ? <ErrorText>{t("home.recipe.pdf-failed")}</ErrorText> : null}
      <RecipeResults query={recipes} empty={<Message title={t("home.recipes.none-title")} text={t("home.cookbooks.no-recipes")} />} />
      <Modal opened={dialog === "edit"} onClose={close} title={t("home.cookbooks.edit")} closeButtonProps={{ "aria-label": t("general.close") }}>
        <BookForm
          book={book}
          onSaved={close}
          leave={saved => navigate(cookbookPath(groupSlug, saved.slug), { replace: true })}
        />
      </Modal>
      <ConfirmDialog
        opened={dialog === "delete"}
        title={t("home.crud.delete-title", { name: book.name })}
        text={t("home.cookbooks.delete-text")}
        action={t("general.delete")}
        loading={remove.isPending}
        error={remove.isError ? t("home.crud.delete-failed") : null}
        onConfirm={() => remove.mutate([book.id])}
        onClose={close}
      />
    </Stack>
  );
}
