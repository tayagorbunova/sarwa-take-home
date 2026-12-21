import type { ComponentProps, ReactNode } from "react";
import styles from "./navigation.module.css";

type NavigationProps = {
  label: string;
  children: ReactNode;
};

type NavigationLinkProps = Omit<ComponentProps<"a">, "className" | "style">;

export function Navigation({ label, children }: NavigationProps) {
  return (
    <nav aria-label={label}>
      <ul role="list" className={styles.links}>
        {children}
      </ul>
    </nav>
  );
}

export function NavigationLink(props: NavigationLinkProps) {
  return (
    <li>
      <a {...props} className={styles.link} />
    </li>
  );
}
