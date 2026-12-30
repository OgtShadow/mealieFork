import { Button, Checkbox, Group, Stack, Text, TextInput } from "@mantine/core";
import { useState } from "react";
import { useAddItem, useCheckItem, useShoppingList } from "../../api/shopping.js";
import { locale, t } from "../../i18n/i18n.js";
import { ingredientParts } from "../../lib/quantity.js";
import { ErrorText } from "../../ui/ErrorText.jsx";
import { PageState } from "../../ui/PageState.jsx";
import { PageTitle } from "../../ui/PageTitle.jsx";
import classes from "./ShoppingPage.module.css";

export function ShoppingPage() {
  const query = useShoppingList();
  return (
    <Stack gap="lg" maw="var(--width-text)">
      <PageTitle>{t("home.nav.shopping")}</PageTitle>
      <AddItem />
      <PageState query={query}>
        {list => list?.listItems.length > 0 ? <Items items={list.listItems} /> : <Text c="dimmed">{t("home.shopping.empty")}</Text>}
      </PageState>
    </Stack>
  );
}

function AddItem() {
  const [name, setName] = useState("");
  const addItem = useAddItem();

  const submit = (event) => {
    event.preventDefault();
    if (name.trim()) addItem.mutate(name.trim(), { onSuccess: () => setName("") });
  };

  return (
    <form onSubmit={submit}>
      <Group align="flex-end" gap="sm" wrap="nowrap">
        <TextInput
          className={classes.field}
          label={t("home.shopping.item")}
          placeholder={t("home.shopping.placeholder")}
          value={name}
          onChange={event => setName(event.currentTarget.value)}
        />
        <Button type="submit" loading={addItem.isPending}>{t("home.shopping.add")}</Button>
      </Group>
      {addItem.isError ? <ErrorText>{t("home.shopping.save-failed")}</ErrorText> : null}
    </form>
  );
}

function Items({ items }) {
  const checkItem = useCheckItem();
  const waiting = items.filter(item => !item.checked);
  const inCart = items.filter(item => item.checked);
  const groups = Map.groupBy(waiting, item => item.label?.id ?? "");
  // Items without a label go last
  const ordered = [...groups].toSorted(([a], [b]) => (a === "") - (b === ""));
  const onCheck = (item, checked) => checkItem.mutate({ item, checked });

  return (
    <>
      <Text c="dimmed" role="status">{t("home.shopping.left", waiting.length)}</Text>
      {checkItem.isError ? <ErrorText>{t("home.shopping.save-failed")}</ErrorText> : null}
      {ordered.map(([id, group]) => (
        <ItemList key={id} title={group[0].label?.name ?? t("home.shopping.other")} color={group[0].label?.color} items={group} onCheck={onCheck} />
      ))}
      {inCart.length > 0 ? <ItemList title={t("home.shopping.in-cart")} items={inCart} onCheck={onCheck} /> : null}
    </>
  );
}

function ItemList({ title, color, items, onCheck }) {
  return (
    <section>
      <h2 className={classes.label}>
        {/* The label color is chosen by the user, so it is data, not a token */}
        {color ? <span className={classes.dot} style={{ backgroundColor: color }} /> : null}
        {title}
      </h2>
      <ul className={classes.list}>
        {items.map(item => (
          <li key={item.id} className={classes.item} data-checked={item.checked}>
            <Checkbox
              classNames={{ body: classes.checkBody, labelWrapper: classes.checkLabel, label: classes.checkText }}
              checked={item.checked}
              onChange={event => onCheck(item, event.currentTarget.checked)}
              label={<ItemText item={item} />}
            />
          </li>
        ))}
      </ul>
    </section>
  );
}

function ItemText({ item }) {
  const { amount, name, note } = ingredientParts(item, 1, locale);
  return (
    <>
      <span>{[name, note].filter(Boolean).join(" ")}</span>
      <span className={classes.quantity}>{amount}</span>
    </>
  );
}
