import { Link } from "react-router";
import { recipePath } from "../api/paths.js";
import { useUser } from "../api/user.js";
import { formatDay, formatWeekday, t } from "../i18n/i18n.js";
import { entriesOn, nextDays } from "../lib/days.js";
import classes from "./DayList.module.css";

export function DayList({ days, entries }) {
  const [today] = nextDays(1);

  return (
    <ul className={classes.days}>
      {days.map(date => (
        <li key={date} className={classes.day} data-today={date === today}>
          <div>
            <h2 className={classes.weekday}>{date === today ? t("home.plan.today") : formatWeekday(date)}</h2>
            <span className={classes.date}>{formatDay(date)}</span>
          </div>
          <Meals entries={entriesOn(entries, date)} />
        </li>
      ))}
    </ul>
  );
}

function Meals({ entries }) {
  const { groupSlug } = useUser();
  if (entries.length === 0) return <span className={classes.empty}>{t("home.plan.empty")}</span>;

  return (
    <ul className={classes.meals}>
      {entries.map(({ id, entryType, recipe, title, text }) => (
        <li key={id}>
          <span className={classes.type}>{t(`meal-plan.${entryType}`)}</span>
          {recipe
            ? <Link className={classes.recipe} to={recipePath(groupSlug, recipe.slug)}>{recipe.name}</Link>
            : <span className={classes.note}>{title || text}</span>}
        </li>
      ))}
    </ul>
  );
}
