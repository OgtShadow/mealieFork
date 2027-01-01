import { Button, Group, Modal, Stack, Text } from "@mantine/core";
import { useState } from "react";
import { Link } from "react-router";
import { listPath } from "../api/paths.js";
import { useAddRecipes, useCurrentList, useShoppingLists } from "../api/shopping.js";
import { t } from "../i18n/i18n.js";
import { ErrorText } from "../ui/ErrorText.jsx";
import { PageState } from "../ui/PageState.jsx";
import { ListSelect } from "./ListSelect.jsx";

/**
 * Adds recipes to a shopping list. `children` gets the chosen list and shows what to choose from;
 * `getRecipes` gets the list too and gives what to add, see useAddRecipes. Unmount it to forget the choice.
 */
export function AddRecipesDialog({ title, text, getRecipes, onClose, children }) {
  return (
    <Modal opened onClose={onClose} title={title} closeButtonProps={{ "aria-label": t("general.close") }}>
      <PageState query={useShoppingLists()}>
        {lists => <AddForm lists={lists} text={text} getRecipes={getRecipes} onClose={onClose}>{children}</AddForm>}
      </PageState>
    </Modal>
  );
}

function AddForm({ lists, text, getRecipes, onClose, children }) {
  const current = useCurrentList(lists);
  const [chosenId, setChosenId] = useState(null);
  const add = useAddRecipes();
  const list = lists.find(({ id }) => id === chosenId) ?? current;
  const recipes = getRecipes(list);

  if (add.isSuccess) {
    return (
      <Stack gap="md">
        <Text role="status">{t("home.shopping.added-to", { name: add.data.name || t("shopping-list.shopping-list") })}</Text>
        <Group justify="flex-end" gap="sm">
          <Button variant="outline" component={Link} to={listPath(add.data.id)}>{t("home.shopping.open-list")}</Button>
          <Button data-autofocus onClick={onClose}>{t("general.close")}</Button>
        </Group>
      </Stack>
    );
  }
  return (
    <Stack gap="md">
      <Text>{text}</Text>
      <ListSelect lists={lists} value={list?.id} onChange={setChosenId} />
      {children(list)}
      {add.isError ? <ErrorText>{t("home.recipe.add-failed")}</ErrorText> : null}
      <Button data-autofocus loading={add.isPending} disabled={recipes.length === 0} onClick={() => add.mutate({ listId: list?.id, recipes })}>
        {t("home.recipe.add")}
      </Button>
    </Stack>
  );
}
