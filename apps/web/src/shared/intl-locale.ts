import { getLocale } from "@/paraglide/runtime.js";

export const INTL_LOCALE = new Intl.Locale(getLocale(), { numberingSystem: "latn" }).toString();

export const DURATION = new Intl.DurationFormat(INTL_LOCALE, { style: "short" });
