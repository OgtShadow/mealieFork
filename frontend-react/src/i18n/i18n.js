import { compile, createCoreContext, registerMessageCompiler, registerMessageResolver, resolveValue, translate } from "@intlify/core-base";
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

/** Reads an API date (YYYY-MM-DD) as a local day. `new Date(text)` would read it as UTC. */
function toLocalDate(text) {
  const [year, month, day] = text.split("-").map(Number);
  return new Date(year, month - 1, day);
}

export const formatWeekday = date => weekday.format(toLocalDate(date));
const fullDate = new Intl.DateTimeFormat(locale, { dateStyle: "long" });

/** A moment from the API as a local day with the year */
export const formatDate = moment => fullDate.format(new Date(moment));
export const formatDay = date => dayMonth.format(toLocalDate(date));
