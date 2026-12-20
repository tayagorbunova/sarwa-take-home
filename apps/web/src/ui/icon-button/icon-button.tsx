import type { Icon as PhosphorIcon } from "@phosphor-icons/react";
import styles from "./icon-button.module.css";

type IconButtonProps = {
  label: string;
  icon: PhosphorIcon;
  onClick: () => void;
};

export function IconButton({ label, icon: Icon, onClick }: IconButtonProps) {
  return (
    <button type="button" aria-label={label} className={styles.button} onClick={onClick}>
      <Icon aria-hidden="true" className={styles.icon} />
    </button>
  );
}
