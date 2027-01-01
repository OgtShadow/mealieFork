import { Button, Modal, Select, Stack, Text, TextInput, VisuallyHidden } from "@mantine/core";
import { mdiMagnify, mdiPlus } from "@mdi/js";
import { useState } from "react";
import { useCategorySet, useForgetCategories, useProducts, useRememberCategory } from "../../api/shoppingCategories.js";
import { t } from "../../i18n/i18n.js";
import { phraseOf } from "../../lib/shoppingCategories.js";
import { matches } from "../../lib/shoppingItems.js";
import { SettingsLayout } from "../../shared/SettingsLayout.jsx";
import { ErrorText } from "../../ui/ErrorText.jsx";
import { FieldsForm } from "../../ui/FieldsForm.jsx";
import { Icon } from "../../ui/Icon.jsx";
import { PageState } from "../../ui/PageState.jsx";
import classes from "./ProductsPage.module.css";
import { StartCategories } from "./StartCategories.jsx";

const SHOWN = 50;
const ALL = "all";
const OTHER = "other";
const AUTO = "auto";
const toOptions = categories => categories.map(({ id, name }) => ({ value: id, label: name }));

/** All products that the app knows, and the own category of each of them. */
export function ProductsPage() {
  const set = useCategorySet();
  const [starting, setStarting] = useState(false);
  return (
    <SettingsLayout title={t("home.shopping.product-categories")} text={t("home.shopping.product-categories-text")}>
      <PageState query={set}>
        {({ categories }) => (categories.length > 0 ? <Products categories={categories} /> : (
          <>
            <Text>{t("home.shopping.products-need-categories")}</Text>
            <Button onClick={() => setStarting(true)}>{t("home.shopping.start-departments")}</Button>
          </>
        ))}
      </PageState>
      <StartCategories opened={starting} onClose={() => setStarting(false)} />
    </SettingsLayout>
  );
}

function Products({ categories }) {
  const query = useProducts();
  const remember = useRememberCategory();
  const forget = useForgetCategories();
  const [search, setSearch] = useState("");
  const [shownCategory, setShownCategory] = useState(ALL);
  const [limit, setLimit] = useState(SHOWN);
  // A product that has just left the shown category stays in its place, so people can fix a mistake
  const [changed, setChanged] = useState([]);
  const [message, setMessage] = useState(null);
  const [adding, setAdding] = useState(false);

  const filter = (setValue, value) => {
    setValue(value);
    setChanged([]);
    setLimit(SHOWN);
  };
  const isShown = ({ key, name, item, category }) =>
    (shownCategory === ALL || (category?.id ?? OTHER) === shownCategory || changed.includes(key))
    && (!search.trim() || matches(`${name} ${item.food?.pluralName ?? ""}`, search));
  const choose = (product, value) => {
    setChanged([...changed, product.key]);
    if (value === AUTO) {
      setMessage(null);
      forget.mutate([product.ruleId]);
      return;
    }
    remember(product.item, value);
    setMessage(t("home.shopping.category-changed", { name: product.name, category: categories.find(({ id }) => id === value).name }));
  };

  return (
    <Stack gap="md">
      <Button className={classes.add} leftSection={<Icon path={mdiPlus} />} onClick={() => setAdding(true)}>{t("home.shopping.product-add")}</Button>
      <div className={classes.filters}>
        <TextInput type="search" label={t("search.search")} value={search} onChange={event => filter(setSearch, event.currentTarget.value)} leftSection={<Icon path={mdiMagnify} />} />
        <Select
          label={t("home.shopping.category-show")}
          data={[{ value: ALL, label: t("home.shopping.category-all") }, { value: OTHER, label: t("home.shopping.other") }, ...toOptions(categories)]}
          value={shownCategory}
          onChange={value => filter(setShownCategory, value)}
          allowDeselect={false}
        />
      </div>
      {forget.isError ? <ErrorText>{t("home.shopping.needs-connection")}</ErrorText> : null}
      <VisuallyHidden role="status">{message}</VisuallyHidden>
      <PageState query={query}>
        {(products) => {
          if (products.length === 0) return <Text c="dimmed">{t("home.shopping.no-products")}</Text>;
          const found = products.filter(isShown);
          return (
            <>
              <Text c="dimmed" role="status">{t("home.crud.count", found.length)}</Text>
              <ul className={classes.list}>
                {found.slice(0, limit).map(product => (
                  <Product key={product.key} product={product} categories={categories} onChoose={value => choose(product, value)} />
                ))}
              </ul>
              {found.length > limit ? <Button variant="outline" onClick={() => setLimit(limit + SHOWN)}>{t("home.recipes.more")}</Button> : null}
            </>
          );
        }}
      </PageState>
      <Modal opened={adding} onClose={() => setAdding(false)} title={t("home.shopping.product-add")} closeButtonProps={{ "aria-label": t("general.close") }}>
        {adding ? (
          <ProductForm
            categories={categories}
            onSave={({ name, categoryId }) => {
              remember({ note: name }, categoryId);
              // Show the new product, wherever it is in the list
              filter(setShownCategory, ALL);
              setSearch(phraseOf(name));
              setAdding(false);
            }}
          />
        ) : null}
      </Modal>
    </Stack>
  );
}

function Product({ product: { name, ruleId, category }, categories, onChoose }) {
  return (
    <li className={classes.row}>
      <div className={classes.name}>
        {name}
        {ruleId ? <span className={classes.meta}>{t("home.shopping.category-yours")}</span> : null}
      </div>
      <Select
        className={classes.category}
        aria-label={t("home.shopping.category-of", { name })}
        data={[...(ruleId ? [{ value: AUTO, label: t("home.shopping.category-auto") }] : []), ...toOptions(categories)]}
        value={category?.id ?? null}
        onChange={onChoose}
        placeholder={t("home.shopping.other")}
        // The color is chosen by the user, so it is data, not a token
        leftSection={category ? <span className={classes.dot} style={{ backgroundColor: category.color }} /> : null}
        allowDeselect={false}
      />
    </li>
  );
}

/** The correction goes to the queue of the device, so there is nothing to wait for. */
function ProductForm({ categories, onSave }) {
  return (
    <FieldsForm
      fields={[
        { name: "name", label: t("home.shopping.product-name"), required: true, check: value => (phraseOf(value) ? null : "home.shopping.name-missing") },
        { name: "categoryId", type: "select", label: t("home.shopping.category"), options: toOptions(categories), required: true },
      ]}
      initial={{ name: "", categoryId: null }}
      save={{ mutate: onSave }}
    />
  );
}
