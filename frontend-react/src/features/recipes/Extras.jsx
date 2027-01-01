import { Anchor, Title } from "@mantine/core";
import { recipeAssetUrl } from "../../api/paths.js";
import { locale, t } from "../../i18n/i18n.js";
import { formatNumber } from "../../lib/quantity.js";
import { SafeMarkdown } from "../../shared/SafeMarkdown.jsx";
import { NUTRITION } from "./nutrition.js";
import classes from "./RecipePage.module.css";

/** Tools, notes, nutrition, files and the source. While cooking only the tools and the notes matter. */
export function Extras({ recipe, cooking }) {
  const nutrition = cooking || !recipe.settings?.showNutrition ? [] : readNutrition(recipe.nutrition);
  const source = cooking ? null : readSource(recipe.orgURL);
  const { tools, notes } = recipe;
  const assets = cooking || !recipe.settings?.showAssets ? [] : recipe.assets ?? [];
  if (tools.length + notes.length + nutrition.length + assets.length === 0 && !source) return null;

  return (
    <div className={classes.extras}>
      {tools.length > 0 ? (
        <section>
          <Title order={2}>{t("tool.required-tools")}</Title>
          <ul className={classes.tools}>{tools.map(({ id, name }) => <li key={id}>{name}</li>)}</ul>
        </section>
      ) : null}
      {notes.length > 0 ? (
        <section>
          <Title order={2}>{t("recipe.notes")}</Title>
          {notes.map(note => (
            <div key={note.referenceId ?? `${note.title} ${note.text}`}>
              {note.title ? <Title order={3} className={classes.sectionTitle}>{note.title}</Title> : null}
              <SafeMarkdown>{note.text}</SafeMarkdown>
            </div>
          ))}
        </section>
      ) : null}
      {nutrition.length > 0 ? (
        <section>
          <Title order={2}>{t("recipe.nutrition")}</Title>
          <p className={classes.muted}>{t("recipe.per-serving")}</p>
          <dl className={classes.nutrition}>
            {nutrition.map(({ key, label, value }) => <div key={key}><dt>{t(label)}</dt><dd>{value}</dd></div>)}
          </dl>
        </section>
      ) : null}
      {assets.length > 0 ? (
        <section>
          <Title order={2}>{t("home.edit.assets")}</Title>
          <ul className={classes.tools}>
            {assets.map(({ name, fileName }) => (
              <li key={fileName}><Anchor className={classes.source} href={recipeAssetUrl(recipe, fileName)} target="_blank" rel="noreferrer">{name}</Anchor></li>
            ))}
          </ul>
        </section>
      ) : null}
      {source ? <p><Anchor className={classes.source} href={source.href} target="_blank" rel="noreferrer">{t("home.recipe.source", { name: source.hostname })}</Anchor></p> : null}
    </div>
  );
}

/** Mealie keeps the values as text, sometimes with a unit: "250 kcal" */
const readNutrition = nutrition => NUTRITION.flatMap(([key, label, suffix]) => {
  const value = Number.parseFloat(nutrition?.[key]);
  return Number.isFinite(value) ? [{ key, label, value: `${formatNumber(value, locale) || 0} ${t(suffix)}` }] : [];
});

/** Only web pages: an imported address could also be "javascript:" */
function readSource(address) {
  if (!address || !URL.canParse(address)) return null;
  const url = new URL(address);
  return ["http:", "https:"].includes(url.protocol) ? url : null;
}
