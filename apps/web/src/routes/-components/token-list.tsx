import type { ReactNode } from "react";
import styles from "./token-list.module.css";

export function TokenList({ children }: { children: ReactNode }) {
  return (
    <ul role="list" className={styles.list}>
      {children}
    </ul>
  );
}

type TokenRowProps = {
  name: string;
  detail: string;
  sample: ReactNode;
};

export function TokenRow({ name, detail, sample }: TokenRowProps) {
  return (
    <li className={styles.row}>
      <div className={styles.sample}>{sample}</div>
      <code translate="no" className={styles.name}>
        {name}
      </code>
      <span className={styles.detail}>{detail}</span>
    </li>
  );
}
