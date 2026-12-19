import type { ReactNode } from "react";
import { cssVariables } from "@/routes/lab/-switcher/css-variables.ts";
import styles from "./list-page.module.css";

type ListPageProps = {
  title: string;
  maxInlineSize: string;
  children: ReactNode;
};

export function ListPage({ title, maxInlineSize, children }: ListPageProps) {
  return (
    <main className={styles.page} style={cssVariables({ "--page-max-inline-size": maxInlineSize })}>
      <h1 className={styles.title}>{title}</h1>
      {children}
    </main>
  );
}
