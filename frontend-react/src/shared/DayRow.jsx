import { Link } from "react-router";
import { plannedRecipePath } from "../api/paths.js";
import { useUser } from "../api/user.js";
import { formatDay, formatWeekday, locale, t } from "../i18n/i18n.js";
import { nextDays } from "../lib/days.js";
import { formatNumber } from "../lib/quantity.js";
import classes from "./DayRow.module.css";

/** The rows of a plan. Put DayRow elements inside. */
export const Days = ({ children }) => <ul className={classes.days}>{children}</ul>;

/** One day with its meals, or another part of the plan with a `title`. Other props go to the row. */
export function DayRow({ date, title, children, ...props }) {
  const isToday = date === nextDays(1)[0];
  return (
    <li className={classes.day} data-today={isToday && !title} {...props}>
      <div>
        <h2 className={classes.weekday}>{title ?? (isToday ? t("home.plan.today") : formatWeekday(date))}</h2>
        {title ? null : <span className={classes.date}>{formatDay(date)}</span>}
      </div>
      <div>{children}</div>
    </li>
  );
}

export const Meals = ({ children }) => <ul className={classes.meals}>{children}</ul>;
export const NoMeals = () => <span className={classes.empty}>{t("home.plan.empty")}</span>;

export const entryName = ({ recipe, title, text }) => recipe?.name ?? (title || text);

/** The type of a meal and its recipe or note. */
export function MealText({ entry }) {
  const { groupSlug } = useUser();
  const { entryType, recipe, recipeScale, title, text } = entry;
  return (
    <div className={classes.meal}>
      <span className={classes.type}>{t(`meal-plan.${entryType}`)}</span>
      {recipe ? (
        <Link className={classes.recipe} to={plannedRecipePath(groupSlug, entry)}>
          {recipe.name}{(recipeScale ?? 1) === 1 ? null : ` ×${formatNumber(recipeScale, locale)}`}
        </Link>
      ) : <span className={classes.note}>{title || text}</span>}
      {text && (recipe || title) ? <span className={classes.text}>{text}</span> : null}
    </div>
  );
}
