import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { cssVariables } from "@/routes/lab/-switcher/css-variables.ts";
import { type LabSection, useLabSection } from "./lab-section.ts";
import styles from "./nav-frame.module.css";
import { ThemeSwitch } from "./theme-switch.tsx";

type NavFrameProps = {
  navWidth: number;
  children: ReactNode;
};

type Section = {
  section: LabSection;
  to: string;
  label: string;
};

const SECTIONS = [
  { section: "app", to: "/lab/layout", label: "App" },
  { section: "components", to: "/lab/layout/components", label: "Components" },
  { section: "docs", to: "/lab/layout/docs", label: "Docs" },
] as const satisfies readonly Section[];

export function NavFrame({ navWidth, children }: NavFrameProps) {
  const current = useLabSection();

  return (
    <div className={styles.frame} style={cssVariables({ "--nav-width": `${navWidth}rem` })}>
      <div className={styles.bar}>
        <Link
          to="/lab/layout"
          search={{}}
          activeOptions={{ exact: true, includeSearch: false }}
          className={styles.name}
        >
          Sarwa take-home
        </Link>
        <nav aria-label="Sections">
          <ul role="list" className={styles.links}>
            {SECTIONS.map((item) => (
              <li key={item.section}>
                <Link
                  to={item.to}
                  search={{}}
                  activeOptions={{ exact: true, includeSearch: false }}
                  aria-current={item.section === current && "page"}
                  className={styles.link}
                >
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <div className={styles.end}>
          <ThemeSwitch />
        </div>
      </div>
      <div className={styles.content}>{children}</div>
    </div>
  );
}
