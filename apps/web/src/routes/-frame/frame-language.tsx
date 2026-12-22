import { TranslateIcon } from "@phosphor-icons/react";
import { IconLink } from "@/ui/button/button.tsx";
import { useLanguageLink } from "./use-language-link.ts";

export function FrameLanguage() {
  const { name, locale, href } = useLanguageLink();

  return <IconLink href={href} hrefLang={locale} lang={locale} label={name} icon={TranslateIcon} />;
}
