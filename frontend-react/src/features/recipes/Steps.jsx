import { Checkbox, Title } from "@mantine/core";
import { t } from "../../i18n/i18n.js";
import { groupBySection } from "../../lib/sections.js";
import { SafeMarkdown } from "../../shared/SafeMarkdown.jsx";
import { Ingredient } from "./Ingredients.jsx";
import classes from "./RecipePage.module.css";

/** With `checks` each step can be marked as done, and it shows the ingredients that it needs. */
export function Steps({ steps, ingredients, scale, checks }) {
  if (steps.length === 0) return null;
  return (
    <section aria-labelledby="steps">
      <Title order={2} id="steps">{t("recipe.instructions")}</Title>
      {groupBySection(steps).map(({ title, start, items }) => (
        <div key={start}>
          {title ? <Title order={3} className={classes.sectionTitle}>{title}</Title> : null}
          <ol className={classes.steps} start={start + 1}>
            {items.map((step, index) => {
              const number = start + index + 1;
              const id = step.id ?? `step-${number}`;
              return checks
                ? <CookStep key={id} step={step} number={number} ingredients={ingredients} scale={scale} done={checks.has(id)} onToggle={() => checks.toggle(id)} />
                : <Step key={id} step={step} number={number} />;
            })}
          </ol>
        </div>
      ))}
    </section>
  );
}

function Step({ step, number }) {
  return (
    <li className={classes.step}>
      <span className={classes.number} aria-hidden="true">{number}</span>
      <div className={classes.stepText}>
        {step.summary ? <strong>{step.summary}</strong> : null}
        <SafeMarkdown>{step.text}</SafeMarkdown>
      </div>
    </li>
  );
}

/** A finished step folds, so the next one moves to the top. */
function CookStep({ step, number, ingredients, scale, done, onToggle }) {
  const ids = new Set(step.ingredientReferences?.map(({ referenceId }) => referenceId));
  const needed = ingredients.filter(item => item.referenceId && ids.has(item.referenceId));
  return (
    <li className={classes.cookStep} data-done={done}>
      <Checkbox
        size="lg"
        classNames={{ body: classes.checkBody, labelWrapper: classes.checkLabel, label: classes.stepLabel }}
        checked={done}
        onChange={onToggle}
        label={[t("home.recipe.step", { n: number }), step.summary].filter(Boolean).join(": ")}
      />
      {done ? null : (
        <>
          {needed.length > 0 ? (
            <ul className={classes.needed}>
              {needed.map(item => <li key={item.referenceId}><Ingredient item={item} scale={scale} /></li>)}
            </ul>
          ) : null}
          <SafeMarkdown>{step.text}</SafeMarkdown>
        </>
      )}
    </li>
  );
}
