import { Anchor, Button, Card, Checkbox, Group, Select, Stack, Text, Title } from "@mantine/core";
import { useState } from "react";
import { Link } from "react-router";
import { useAskAi, useCorrectName, useRefuseGuess, useRememberCategory } from "../../api/shoppingCategories.js";
import { useUser } from "../../api/user.js";
import { t } from "../../i18n/i18n.js";
import { phraseOf, productName } from "../../lib/shoppingCategories.js";
import { ErrorText } from "../../ui/ErrorText.jsx";
import classes from "./AiProposals.module.css";

/** Asks the AI about unknown products and shows what it chose. `onReplaceFood(item, food)` puts another product in the item. */
export function AiProposals({ items, categories, onReplaceFood }) {
  const { proposals, failure } = useAskAi(items);
  if (failure === "key") {
    return <Text c="dimmed">{t("home.shopping.ai-key-refused")} <Anchor component={Link} to="/user/shopping-categories">{t("home.shopping.ai-key-open")}</Anchor></Text>;
  }
  return proposals.length > 0 ? <Proposals proposals={proposals} categories={categories} onReplaceFood={onReplaceFood} /> : null;
}

/** The categories that this person has not accepted yet. An accepted one is a correction like any other. */
function Proposals({ proposals, categories, onReplaceFood }) {
  const { canOrganize } = useUser();
  const remember = useRememberCategory();
  const correctName = useCorrectName(onReplaceFood);
  const refuse = useRefuseGuess();
  // What the user changed here, by the id of the guess: { categoryId, keepsName }
  const [changes, setChanges] = useState({});
  const change = (id, values) => setChanges({ ...changes, [id]: { ...changes[id], ...values } });
  const canCorrect = ({ guess, item }) => !!guess.name && canOrganize && !!item.food?.id;

  const accept = (proposal) => {
    const { guess, item, category } = proposal;
    const { categoryId = category.id, keepsName = false } = changes[guess.id] ?? {};
    remember(item, categoryId);
    if (canCorrect(proposal) && !keepsName) {
      remember({ food: { name: guess.name } }, categoryId);
      correctName(item, guess.name);
    }
  };

  return (
    <Card component="section" aria-label={t("home.shopping.ai-proposals")} withBorder>
      <Stack gap="md">
        <div>
          <Title order={2} fz="lg">{t("home.shopping.ai-proposals")}</Title>
          <Text c="dimmed">{t("home.shopping.ai-proposals-text")}</Text>
        </div>
        <ul className={classes.list}>
          {proposals.map((proposal) => {
            const { guess, item, category } = proposal;
            const name = phraseOf(productName(item));
            return (
              <li key={guess.id} className={classes.row}>
                <Select
                  label={name}
                  aria-label={t("home.shopping.category-of", { name })}
                  data={categories.map(({ id, name: text }) => ({ value: id, label: text }))}
                  value={changes[guess.id]?.categoryId ?? category.id}
                  onChange={categoryId => change(guess.id, { categoryId })}
                  allowDeselect={false}
                />
                {canCorrect(proposal) ? (
                  <Checkbox
                    label={t("home.shopping.ai-correct-name", { name: guess.name })}
                    checked={!changes[guess.id]?.keepsName}
                    onChange={event => change(guess.id, { keepsName: !event.currentTarget.checked })}
                  />
                ) : null}
                <Group gap="sm">
                  <Button onClick={() => accept(proposal)} aria-label={t("home.shopping.ai-accept-name", { name })}>{t("home.shopping.ai-accept")}</Button>
                  <Button variant="outline" onClick={() => refuse.mutate(guess.id)} disabled={refuse.isPending} aria-label={t("home.shopping.ai-refuse-name", { name })}>
                    {t("home.shopping.ai-refuse")}
                  </Button>
                </Group>
              </li>
            );
          })}
        </ul>
        {refuse.isError ? <ErrorText>{t("home.shopping.needs-connection")}</ErrorText> : null}
        {proposals.length > 1 ? <div><Button variant="outline" onClick={() => proposals.forEach(accept)}>{t("home.shopping.ai-accept-all", proposals.length)}</Button></div> : null}
      </Stack>
    </Card>
  );
}
