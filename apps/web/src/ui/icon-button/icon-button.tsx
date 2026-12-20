import type { Icon as PhosphorIcon } from "@phosphor-icons/react";
import styles from "./icon-button.module.css";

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

export function IconButton({ label, icon: Icon, size = "medium", onClick }: IconButtonProps) {
  return (
    <button
      type="button"
      aria-label={label}
      data-size={size}
      className={styles.button}
      onClick={onClick}
    >
      <Icon aria-hidden="true" weight={ICON_WEIGHTS[size]} className={styles.icon} />
    </button>
  );
}
