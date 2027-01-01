import { compile, createCoreContext, registerMessageCompiler, registerMessageResolver, resolveValue, translate } from "@intlify/core-base";
import { toLocalDate } from "../lib/days.js";
import { pluralIndex } from "./plural.js";

const STORAGE_KEY = "mealie.locale";
const LOADERS = {
  "pl-PL": () => Promise.all([import("../../../frontend/app/lang/messages/pl-PL.json"), import("./pl.json")]),
  "en-US": () => Promise.all([import("../../../frontend/app/lang/messages/en-US.json"), import("./en.json")]),
};

registerMessageCompiler(compile);
registerMessageResolver(resolveValue);

export const locale = pickLocale();
let context;

function pickLocale() {
  const saved = localStorage.getItem(STORAGE_KEY);
  if (LOADERS[saved]) return saved;
  return navigator.language.startsWith("pl") ? "pl-PL" : "en-US";
}

export async function loadMessages() {
  const [mealie, home] = await LOADERS[locale]();
  context = createCoreContext({
    locale,
    messages: { [locale]: { ...mealie.default, ...home.default } },
    pluralRules: { "pl-PL": pluralIndex },
  });
  document.documentElement.lang = locale;
}

/** Translates a key. Pass an object with named values, or a number to choose the plural form. */
export function t(key, values = {}) {
  return translate(context, key, values);
}

export function setLocale(next) {
  localStorage.setItem(STORAGE_KEY, next);
  window.location.reload();
}

const weekday = new Intl.DateTimeFormat(locale, { weekday: "long" });
const dayMonth = new Intl.DateTimeFormat(locale, { day: "numeric", month: "long" });

export const formatWeekday = date => weekday.format(toLocalDate(date));
const fullDate = new Intl.DateTimeFormat(locale, { dateStyle: "long" });

/** A moment from the API as a local day with the year */
export const formatDate = moment => fullDate.format(new Date(moment));
export const formatDay = date => dayMonth.format(toLocalDate(date));

/** "28 grudnia – 3 stycznia" */
export const formatDays = (start, end) => dayMonth.formatRange(toLocalDate(start), toLocalDate(end));

/** The name of a day of the week, where 0 is Sunday. 4 January 2026 was a Sunday. */
export const formatWeekdayIndex = day => weekday.format(new Date(2026, 0, 4 + day));

const dateTime = new Intl.DateTimeFormat(locale, { dateStyle: "medium", timeStyle: "short" });
export const formatDateTime = moment => dateTime.format(new Date(moment));
