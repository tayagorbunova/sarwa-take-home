import { Button as BaseButton } from "@base-ui/react/button";
import type { Icon as PhosphorIcon } from "@phosphor-icons/react";
import type { ComponentProps, ReactNode } from "react";
import styles from "./navigation.module.css";

type NavigationProps = {
  label: string;
  children: ReactNode;
};

type NavigationLinkProps = Omit<ComponentProps<"a">, "className" | "style">;

type NavigationButtonProps = Omit<
  ComponentProps<typeof BaseButton>,
  "className" | "style" | "render" | "children" | "disabled" | "focusableWhenDisabled"
> & {
  icon: PhosphorIcon;
  children: string;
};

type NavigationIconLinkProps = Omit<ComponentProps<"a">, "className" | "style" | "children"> & {
  icon: PhosphorIcon;
  children: string;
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

export function NavigationLink(props: NavigationLinkProps) {
  return (
    <li>
      <a {...props} className={styles.link} />
    </li>
  );
}

export function NavigationButton({ icon: Icon, children, ...props }: NavigationButtonProps) {
  return (
    <BaseButton {...props} className={`${styles.link} ${styles.withIcon} ${styles.button}`}>
      <Icon aria-hidden="true" className={styles.icon} />
      {children}
    </BaseButton>
  );
}

export function NavigationIconLink({ icon: Icon, children, ...props }: NavigationIconLinkProps) {
  return (
    <a {...props} className={`${styles.link} ${styles.withIcon}`}>
      <Icon aria-hidden="true" className={styles.icon} />
      {children}
    </a>
  );
}
