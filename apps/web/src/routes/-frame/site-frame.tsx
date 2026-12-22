import { ChartBarIcon, FileTextIcon, SquaresFourIcon } from "@phosphor-icons/react";
import { createLink, Link, Outlet } from "@tanstack/react-router";
import { ThemeSwitch } from "@/features/theme";
import { m } from "@/paraglide/messages.js";
import { useIsPhone } from "@/shared/use-is-phone.ts";
import { Navigation, NavigationLink } from "@/ui/navigation/navigation.tsx";
import { FrameDemo } from "./frame-demo.tsx";
import { FrameLanguage } from "./frame-language.tsx";
import { FrameMenu } from "./frame-menu.tsx";
import { SarwaEmblem } from "./sarwa-emblem.tsx";
import styles from "./site-frame.module.css";

const LIST_PAGE = { exact: true, includeSearch: false };

const SectionLink = createLink(NavigationLink);

function FrameControls() {
  const isPhone = useIsPhone();

  if (isPhone) {
    return <FrameMenu />;
  }

  return (
    <div className={styles.end}>
      <ThemeSwitch />
      <FrameLanguage />
      <FrameDemo />
    </div>
  );
}

export function SiteFrame() {
  return (
    <div className={styles.frame}>
      <header className={styles.bar}>
        <Link to="/" activeOptions={LIST_PAGE} className={styles.name}>
          <SarwaEmblem className={styles.emblem} />
          {m.app_title()}
        </Link>
        <Navigation label={m.sections_label()}>
          <SectionLink to="/" icon={ChartBarIcon} activeOptions={LIST_PAGE}>
            {m.section_app()}
          </SectionLink>
          <SectionLink to="/components" icon={SquaresFourIcon}>
            {m.section_components()}
          </SectionLink>
          <SectionLink to="/docs" icon={FileTextIcon}>
            {m.section_docs()}
          </SectionLink>
        </Navigation>
        <FrameControls />
      </header>
      <main className={styles.content}>
        <Outlet />
      </main>
    </div>
  );
}
