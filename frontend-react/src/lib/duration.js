const UNITS = [["day", 86400], ["hour", 3600], ["minute", 60], ["second", 1]];

function formatDuration(seconds, locale, unitDisplay) {
  let rest = Math.round(seconds);
  const parts = [];
  for (const [unit, size] of UNITS) {
    const amount = Math.floor(rest / size);
    rest -= amount * size;
    if (amount > 0) parts.push(new Intl.NumberFormat(locale, { style: "unit", unit, unitDisplay }).format(amount));
  }
  return parts.join(" ");
}

/**
 * The time of a recipe: the length followed by the free text, such as "3 godziny i cała noc".
 * Either can be missing. Set `unitDisplay` to "short" for "3 godz.".
 */
export const recipeTime = (seconds, text, locale, unitDisplay = "long") =>
  [seconds ? formatDuration(seconds, locale, unitDisplay) : "", text?.trim()].filter(Boolean).join(" ");
