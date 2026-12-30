import { Link } from "react-router";
import { recipePath } from "../api/paths.js";
import { formatDay, formatWeekday, t } from "../i18n/i18n.js";
import { nextDays } from "../lib/days.js";
import classes from "./DayList.module.css";

export function DayList({ days, entries }) {
  const byDate = Map.groupBy(entries, entry => entry.date);
  const [today] = nextDays(1);

  return (
    <ul className={classes.days}>
      {days.map(date => (
        <li key={date} className={classes.day} data-today={date === today}>
          <div>
            <h2 className={classes.weekday}>{date === today ? t("home.plan.today") : formatWeekday(date)}</h2>
            <span className={classes.date}>{formatDay(date)}</span>
          </div>
          <ul className={classes.meals}>
            {(byDate.get(date) ?? []).map(entry => (
              <li key={entry.id}>
                <span className={classes.type}>{t(`meal-plan.${entry.entryType}`)}</span>
                <Link className={classes.recipe} to={recipePath(entry.recipe.slug)}>{entry.recipe.name}</Link>
              </li>
            ))}
            {byDate.has(date) ? null : <li className={classes.empty}>{t("home.plan.empty")}</li>}
          </ul>
        </li>
      ))}
    </ul>
  );
}
