import { createLink, Link, Outlet } from "@tanstack/react-router";
import { ThemeSwitch } from "@/features/theme";
import { m } from "@/paraglide/messages.js";
import { Navigation, NavigationLink } from "@/ui/navigation/navigation.tsx";
import { FrameDemo } from "./frame-demo.tsx";
import { FrameLanguage } from "./frame-language.tsx";
import styles from "./site-frame.module.css";

const LIST_PAGE = { exact: true, includeSearch: false };

const SectionLink = createLink(NavigationLink);

export function SiteFrame() {
  return (
    <div className={styles.frame}>
      <header className={styles.bar}>
        <Link to="/" activeOptions={LIST_PAGE} className={styles.name}>
          {m.app_title()}
        </Link>
        <div className={styles.sections}>
          <Navigation label={m.sections_label()}>
            <SectionLink to="/" activeOptions={LIST_PAGE}>
              {m.section_app()}
            </SectionLink>
            <SectionLink to="/components">{m.section_components()}</SectionLink>
            <SectionLink to="/docs">{m.section_docs()}</SectionLink>
          </Navigation>
        </div>
        <div className={styles.end}>
          <ThemeSwitch />
          <FrameLanguage />
          <FrameDemo />
        </div>
      </header>
      <main className={styles.content}>
        <Outlet />
      </main>
    </div>
  );
}
