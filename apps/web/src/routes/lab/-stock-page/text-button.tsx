import type { ReactNode } from "react";
import styles from "./text-button.module.css";

type TextButtonProps = {
  children: ReactNode;
  onClick?: () => void;
};

export function TextButton({ children, onClick }: TextButtonProps) {
  return (
    <button type="button" className={styles.textButton} onClick={onClick}>
      {children}
    </button>
  );
}
