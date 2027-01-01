const pad = part => String(part).padStart(2, "0");
const toDay = date => [date.getFullYear(), pad(date.getMonth() + 1), pad(date.getDate())].join("-");

/** Reads an API date (YYYY-MM-DD) as a local day. `new Date(text)` would read it as UTC. */
export function toLocalDate(day) {
  const [year, month, date] = day.split("-").map(Number);
  return new Date(year, month - 1, date);
}

/** False for a wrong text and for a day that does not exist, such as 2026-02-30. */
export const isDay = text => /^\d{4}-\d{2}-\d{2}$/.test(text ?? "") && toDay(toLocalDate(text)) === text;

export function addDays(day, count) {
  const date = toLocalDate(day);
  return toDay(new Date(date.getFullYear(), date.getMonth(), date.getDate() + count));
}

/** Local days as YYYY-MM-DD, starting from `from`. */
export const nextDays = (count, from = new Date()) => Array.from({ length: count }, (_, i) => addDays(toDay(from), i));

/** The first day of the week with this day. `firstDay` is 0 for Sunday, as in the settings of the household. */
export const weekStart = (day, firstDay) => addDays(day, -((toLocalDate(day).getDay() - firstDay + 7) % 7));
