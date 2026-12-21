import { Button as BaseButton } from "@base-ui/react/button";
import type { Icon as PhosphorIcon } from "@phosphor-icons/react";
import type { ComponentProps } from "react";
import styles from "./button.module.css";

type BaseProps = Omit<
  ComponentProps<typeof BaseButton>,
  "className" | "style" | "render" | "children" | "disabled" | "focusableWhenDisabled"
>;

type ButtonProps = BaseProps & {
  children: string;
};

type IconButtonProps = BaseProps & {
  label: string;
  icon: PhosphorIcon;
  size?: "medium" | "small";
};

const ICON_WEIGHTS = {
  medium: "regular",
  small: "bold",
} as const;

export function Button({ children, ...props }: ButtonProps) {
  return (
    <BaseButton {...props} className={`${styles.button} ${styles.text}`}>
      {children}
    </BaseButton>
  );
}

export function IconButton({ label, icon: Icon, size = "medium", ...props }: IconButtonProps) {
  return (
    <BaseButton
      {...props}
      aria-label={label}
      data-size={size}
      className={`${styles.button} ${styles.round}`}
    >
      <Icon aria-hidden="true" weight={ICON_WEIGHTS[size]} className={styles.icon} />
    </BaseButton>
  );
}
