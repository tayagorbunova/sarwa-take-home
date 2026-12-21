import { TranslateIcon } from "@phosphor-icons/react";
import { useLocation } from "@tanstack/react-router";
import { m } from "@/paraglide/messages.js";
import { getLocale, type Locale, localizeHref } from "@/paraglide/runtime.js";
import { IconLink } from "@/ui/button/button.tsx";

const OTHER_LOCALE: Record<Locale, Locale> = { en: "ar", ar: "en" };

export function FrameLanguage() {
  const location = useLocation();
  const locale = OTHER_LOCALE[getLocale()];
  const name = m.language_name({}, { locale });
  const href = localizeHref(location.href, { locale });

  return <IconLink href={href} hrefLang={locale} lang={locale} label={name} icon={TranslateIcon} />;
}
