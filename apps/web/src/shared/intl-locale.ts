import { getLocale } from "@/paraglide/runtime.js";

export const INTL_LOCALE = new Intl.Locale(getLocale(), { numberingSystem: "latn" }).toString();
