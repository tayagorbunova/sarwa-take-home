import { BackLink } from "./back-link.tsx";
import styles from "./stock-not-found.module.css";

type StockNotFoundProps = {
  symbol: string;
};

export function StockNotFound({ symbol }: StockNotFoundProps) {
  return (
    <article className={styles.pane}>
      <BackLink />
      <div className={styles.message}>
        <h1 className={styles.title}>Stock not found</h1>
        <p className={styles.detail}>
          There’s no stock with the symbol “<bdi translate="no">{symbol}</bdi>”.
        </p>
      </div>
    </article>
  );
}
