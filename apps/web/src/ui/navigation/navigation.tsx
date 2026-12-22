import type { Icon as PhosphorIcon } from "@phosphor-icons/react";
import type { ComponentProps, ReactNode } from "react";
import styles from "./navigation.module.css";

type NavigationProps = {
  label: string;
  children: ReactNode;
};

type NavigationLinkProps = Omit<ComponentProps<"a">, "className" | "style"> & {
  icon: PhosphorIcon;
};

type NavigationButtonProps = Omit<ComponentProps<"button">, "className" | "style" | "type"> & {
  icon: PhosphorIcon;
};

export function Navigation({ label, children }: NavigationProps) {
  return (
    <nav aria-label={label}>
      <ul role="list" className={styles.links}>
        {children}
      </ul>
    </nav>
  );
}

export function NavigationLink({ icon: Icon, children, ...props }: NavigationLinkProps) {
  const weight = props["aria-current"] === "page" ? "fill" : "regular";

  return (
    <li>
      <a {...props} className={styles.link}>
        <Icon aria-hidden="true" weight={weight} className={styles.icon} />
        {children}
      </a>
    </li>
  );
}

export function NavigationButton({ icon: Icon, children, ...props }: NavigationButtonProps) {
  return (
    <button {...props} type="button" className={styles.link}>
      <Icon aria-hidden="true" className={styles.icon} />
      {children}
    </button>
  );
}
