import { useLocation } from "@tanstack/react-router";
import { m } from "@/paraglide/messages.js";
import { getLocale, type Locale, localizeHref } from "@/paraglide/runtime.js";

const OTHER_LOCALE: Record<Locale, Locale> = { en: "ar", ar: "en" };

export function useLanguageLink() {
  const location = useLocation();
  const locale = OTHER_LOCALE[getLocale()];

  return {
    name: m.language_name({}, { locale }),
    locale,
    href: localizeHref(location.href, { locale }),
  };
}
