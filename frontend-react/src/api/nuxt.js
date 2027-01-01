// Replacements for the Nuxt functions that the copied API client calls.
import { locale } from "../i18n/i18n.js";
import { readToken } from "../lib/token.js";
import { http } from "./http.js";

export const useNuxtApp = () => ({ $axios: http });
export const useMealieAuth = () => ({ token: { value: readToken() } });
export const useGlobalI18n = () => ({ locale: { value: locale } });
