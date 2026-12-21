import { TranslateIcon } from "@phosphor-icons/react";
import { useLocation } from "@tanstack/react-router";
import { m } from "@/paraglide/messages.js";
import { getLocale, type Locale, localizeHref } from "@/paraglide/runtime.js";
import { IconLink } from "@/ui/button/button.tsx";
import { NavigationIconLink } from "@/ui/navigation/navigation.tsx";
import { useIsWideFrame } from "./use-is-wide-frame.ts";

const OTHER_LOCALE: Record<Locale, Locale> = { en: "ar", ar: "en" };

export function FrameLanguage() {
  const isWide = useIsWideFrame();
  const location = useLocation();
  const locale = OTHER_LOCALE[getLocale()];
  const name = m.language_name({}, { locale });
  const href = localizeHref(location.href, { locale });

  return isWide ? (
    <NavigationIconLink href={href} hrefLang={locale} lang={locale} icon={TranslateIcon}>
      {name}
    </NavigationIconLink>
  ) : (
    <IconLink href={href} hrefLang={locale} lang={locale} label={name} icon={TranslateIcon} />
  );
}
