import { Button, Checkbox, Group, Stack, Text, TextInput, Title } from "@mantine/core";
import { useState } from "react";
import { useAddItems, useCheckItem, useShoppingItems } from "../../api/shopping.js";
import { locale, t } from "../../i18n/i18n.js";
import { formatQuantity } from "../../lib/quantity.js";
import { PageState } from "../../ui/PageState.jsx";
import classes from "./ShoppingPage.module.css";

export function ShoppingPage() {
  const query = useShoppingItems();
  return (
    <Stack gap="lg" maw="var(--width-text)">
      <Title>{t("home.nav.shopping")}</Title>
      <AddItem />
      <PageState query={query}>{items => <Items items={items} />}</PageState>
    </Stack>
  );
}

function AddItem() {
  const [name, setName] = useState("");
  const addItems = useAddItems();

  const submit = (event) => {
    event.preventDefault();
    const food = name.trim();
    if (!food) return;
    addItems.mutate([{ quantity: 0, unit: null, food: { name: food, label: null }, note: "" }], { onSuccess: () => setName("") });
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
        <Button type="submit" loading={addItems.isPending}>{t("home.shopping.add")}</Button>
      </Group>
      {addItems.isError ? <Text c="danger" role="alert">{t("home.shopping.save-failed")}</Text> : null}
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
  const onCheck = (id, checked) => checkItem.mutate({ id, checked });

  return (
    <>
      <Text c="dimmed" role="status">{t("home.shopping.left", waiting.length)}</Text>
      {checkItem.isError ? <Text c="danger" role="alert">{t("home.shopping.save-failed")}</Text> : null}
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
              onChange={event => onCheck(item.id, event.currentTarget.checked)}
              label={(
                <>
                  <span>{item.food?.name ?? item.note}</span>
                  <span className={classes.quantity}>{[formatQuantity(item.quantity, 1, locale), item.unit?.name].filter(Boolean).join(" ")}</span>
                </>
              )}
            />
          </li>
        ))}
      </ul>
    </section>
  );
}
