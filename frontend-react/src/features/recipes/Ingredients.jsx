import { Checkbox, Title } from "@mantine/core";
import { Link, useParams } from "react-router";
import { recipePath } from "../../api/paths.js";
import { locale, t } from "../../i18n/i18n.js";
import { foodName, ingredientParts } from "../../lib/quantity.js";
import { groupBySection } from "../../lib/sections.js";
import { SafeInlineMarkdown } from "../../shared/SafeMarkdown.jsx";
import classes from "./RecipePage.module.css";

/** With `checks` each ingredient can be ticked. */
export function Ingredients({ items, scale, checks, children }) {
  return (
    <section aria-labelledby="ingredients">
      <Title order={2} id="ingredients">{t("recipe.ingredients")}</Title>
      {children}
      {groupBySection(items).map(({ title, start, items: group }) => (
        <div key={start}>
          {title ? <Title order={3} className={classes.sectionTitle}>{title}</Title> : null}
          <ul className={classes.ingredients}>
            {group.map((item, index) => {
              const id = item.referenceId ?? `ingredient-${start + index}`;
              const text = <Ingredient item={item} scale={scale} />;
              return (
                <li key={id} data-done={checks?.has(id)}>
                  {checks ? (
                    <Checkbox
                      size="lg"
                      classNames={{ body: classes.checkBody, labelWrapper: classes.checkLabel }}
                      checked={checks.has(id)}
                      onChange={() => checks.toggle(id)}
                      label={text}
                    />
                  ) : text}
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </section>
  );
}

/** With `plain` a linked recipe is only text, for places where people should not leave. */
export function Ingredient({ item, scale, plain = false }) {
  const { groupSlug, shareId } = useParams();
  const { amount, name, note, plural } = ingredientParts(item, scale, locale);
  const substitutes = (item.substitutions ?? []).map(({ substituteFood, note: hint }) => [foodName(substituteFood, plural), hint].filter(Boolean).join(" ")).join(", ");
  const linked = !shareId && !plain && item.referencedRecipe?.slug;
  return (
    <>
      {amount ? <strong>{amount} </strong> : null}
      {linked ? <Link className={classes.recipeLink} to={recipePath(groupSlug, linked)}>{name}</Link> : name}
      {/* An ingredient that was never split into parts is all in the note */}
      {note ? <>{name ? " " : ""}<span className={name ? classes.note : undefined}><SafeInlineMarkdown>{note}</SafeInlineMarkdown></span></> : null}
      {substitutes ? <span className={classes.substitutes}>{t("home.recipe.substitutes", { names: substitutes })}</span> : null}
    </>
  );
}
