import { ListIcon, TranslateIcon } from "@phosphor-icons/react";
import { useId, useRef } from "react";
import { DemoHint, DemoSettings, dismissHintOnOpen, useIsHintOpen } from "@/features/demo-panel";
import { ThemePicker } from "@/features/theme";
import { m } from "@/paraglide/messages.js";
import { ButtonLink } from "@/ui/button/button.tsx";
import { NavigationButton } from "@/ui/navigation/navigation.tsx";
import { Sheet } from "@/ui/sheet/sheet.tsx";
import styles from "./frame-menu.module.css";
import { useLanguageLink } from "./use-language-link.ts";

function LanguageLink() {
  const { name, locale, href } = useLanguageLink();

  return (
    <ButtonLink href={href} hrefLang={locale} lang={locale} icon={TranslateIcon}>
      {name}
    </ButtonLink>
  );
}

export function FrameMenu() {
  const opener = useRef<HTMLButtonElement>(null);
  const isHintOpen = useIsHintOpen();
  const demoTitleId = useId();
  const trigger = (
    <NavigationButton ref={opener} icon={ListIcon}>
      {m.menu_title()}
    </NavigationButton>
  );

  return (
    <>
      <Sheet
        trigger={trigger}
        title={m.menu_title()}
        closeLabel={m.menu_close()}
        onOpenChange={dismissHintOnOpen}
      >
        <div className={styles.row}>
          <span>{m.theme_label()}</span>
          <ThemePicker />
        </div>
        <div className={styles.row}>
          <span>{m.language_label()}</span>
          <LanguageLink />
        </div>
        <section aria-labelledby={demoTitleId} className={styles.demo}>
          <div className={styles.head}>
            <h3 id={demoTitleId} className={styles.title}>
              {m.demo_title()}
            </h3>
            <p className={styles.description}>{m.demo_description()}</p>
          </div>
          <DemoSettings />
        </section>
      </Sheet>
      <DemoHint
        anchor={opener}
        open={isHintOpen}
        side="top"
        align="center"
        positionMethod="fixed"
      />
    </>
  );
}
