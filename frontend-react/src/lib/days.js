/** Local days as YYYY-MM-DD, starting from `from`. */
export function nextDays(count, from = new Date()) {
  return Array.from({ length: count }, (_, i) => {
    const date = new Date(from.getFullYear(), from.getMonth(), from.getDate() + i);
    return [date.getFullYear(), date.getMonth() + 1, date.getDate()].map(part => String(part).padStart(2, "0")).join("-");
  });
}

/** Entries of one day. An entry can last several days, until `endDate`. */
export const entriesOn = (entries, day) => entries.filter(({ date, endDate }) => date <= day && day <= (endDate ?? date));
