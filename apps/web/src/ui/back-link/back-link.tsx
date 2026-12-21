import { CaretLeftIcon } from "@phosphor-icons/react";
import type { ComponentProps } from "react";
import styles from "./back-link.module.css";

type BackLinkProps = Omit<ComponentProps<"a">, "className" | "style">;

export function BackLink({ children, ...props }: BackLinkProps) {
  return (
    <a {...props} className={styles.link}>
      <CaretLeftIcon aria-hidden="true" className={styles.icon} />
      {children}
    </a>
  );
}
