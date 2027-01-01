import { Button, Group, Modal, Select, Stack, TextInput } from "@mantine/core";
import { useState } from "react";
import { locale, t } from "../../i18n/i18n.js";
import { formatNumber } from "../../lib/quantity.js";
import { phraseOf, productName } from "../../lib/shoppingCategories.js";
import { parseQuantity } from "../../lib/shoppingItems.js";

/**
 * People change the product and the note on their own. A new product is a food without an id, see api/shoppingProducts.js.
 * `own` comes from useCategories. Someone with own categories chooses one of them instead of a label, and then
 * onSave gets it as the second argument: { item, id }.
 */
export function ItemEditor({ item, labels, own, onSave, onRemove, onClose }) {
  return (
    <Modal opened={!!item} onClose={onClose} title={t("home.shopping.edit")} closeButtonProps={{ "aria-label": t("general.close") }}>
      {item ? <ItemForm item={item} labels={labels} own={own} onSave={onSave} onRemove={onRemove} /> : null}
    </Modal>
  );
}

function ItemForm({ item, labels, own, onSave, onRemove }) {
  const startQuantity = formatNumber(item.quantity, locale);
  // An ingredient that is only a text says more than the name of a product
  const isText = !item.food && item.recipeReferences?.length > 0;
  // Older items, and the ones of people who may not add foods, have the product in the note
  const start = item.food || isText ? { product: item.food?.name ?? "", note: item.note ?? "" } : { product: item.note ?? "", note: "" };
  const [product, setProduct] = useState(start.product);
  const [note, setNote] = useState(start.note);
  const [quantity, setQuantity] = useState(startQuantity);
  const [labelId, setLabelId] = useState(item.label?.id ?? null);
  // undefined: the user has not chosen, so the category follows the name
  const [chosenId, setChosenId] = useState();
  const isNewProduct = !isText && (product.trim() !== start.product || (!item.food && note.trim() !== ""));
  const renamed = isNewProduct ? { ...item, food: { name: product.trim() } } : { ...item, note: item.food || isText ? note.trim() : item.note };
  const phrase = phraseOf(productName(renamed));
  const [confirming, setConfirming] = useState(false);
  const amount = parseQuantity(quantity);
  const nameMissing = !(isText ? note : product).trim();

  const submit = (event) => {
    event.preventDefault();
    if (nameMissing || amount === null) return;
    const changes = {};
    if (isNewProduct) Object.assign(changes, { food: { name: product.trim() }, note: note.trim() });
    else if (note.trim() !== start.note) changes.note = note.trim();
    // An untouched field may show a rounded number
    if (quantity !== startQuantity) changes.quantity = amount;
    if (labelId !== (item.label?.id ?? null)) Object.assign(changes, { labelId, label: labels.find(label => label.id === labelId) ?? null });
    onSave(changes, chosenId ? { item: renamed, id: chosenId } : null);
  };

  return (
    <form onSubmit={submit}>
      <Stack gap="md">
        <TextInput
          label={t("home.shopping.item")}
          value={isText ? note : product}
          onChange={event => (isText ? setNote : setProduct)(event.currentTarget.value)}
          error={nameMissing ? t("home.shopping.name-missing") : null}
          data-autofocus
        />
        {isText ? null : <TextInput label={t("home.shopping.note")} value={note} onChange={event => setNote(event.currentTarget.value)} />}
        <TextInput
          label={item.unit ? `${t("home.shopping.quantity")} (${item.unit.name})` : t("home.shopping.quantity")}
          inputMode="decimal"
          value={quantity}
          onChange={event => setQuantity(event.currentTarget.value)}
          error={amount === null ? t("home.shopping.quantity-wrong") : null}
        />
        {own.isOwn && phrase ? (
          <Select
            label={t("home.shopping.category")}
            description={chosenId ? t("home.shopping.category-remembered", { phrase }) : null}
            data={own.categories.map(({ id, name }) => ({ value: id, label: name }))}
            value={chosenId ?? own.categoryOf(renamed)?.id ?? null}
            onChange={setChosenId}
            placeholder={t("home.shopping.other")}
            allowDeselect={false}
          />
        ) : null}
        {!own.isOwn && labels.length > 0 ? (
          <Select
            label={t("shopping-list.label")}
            data={labels.map(({ id, name }) => ({ value: id, label: name }))}
            value={labelId}
            onChange={setLabelId}
            placeholder={t("home.shopping.other")}
            clearable
            clearButtonProps={{ "aria-label": t("general.clear") }}
          />
        ) : null}
        <Group justify="space-between" gap="sm">
          <Button color="danger" variant="outline" onClick={confirming ? onRemove : () => setConfirming(true)} onBlur={() => setConfirming(false)}>
            {t(confirming ? "home.share.confirm" : "general.delete")}
          </Button>
          <Button type="submit">{t("general.save")}</Button>
        </Group>
      </Stack>
    </form>
  );
}
