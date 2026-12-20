import { Button as BaseButton } from "@base-ui/react/button";
import type { Icon as PhosphorIcon } from "@phosphor-icons/react";
import styles from "./button.module.css";

type ButtonProps = {
  children: string;
  onClick: () => void;
};

type IconButtonProps = {
  label: string;
  icon: PhosphorIcon;
  size?: "medium" | "small";
  onClick: () => void;
};

const ICON_WEIGHTS = {
  medium: "regular",
  small: "bold",
} as const;

export function Button({ children, onClick }: ButtonProps) {
  return (
    <BaseButton className={`${styles.button} ${styles.text}`} onClick={onClick}>
      {children}
    </BaseButton>
  );
}

export function IconButton({ label, icon: Icon, size = "medium", onClick }: IconButtonProps) {
  return (
    <BaseButton
      aria-label={label}
      data-size={size}
      className={`${styles.button} ${styles.round}`}
      onClick={onClick}
    >
      <Icon aria-hidden="true" weight={ICON_WEIGHTS[size]} className={styles.icon} />
    </BaseButton>
  );
}
