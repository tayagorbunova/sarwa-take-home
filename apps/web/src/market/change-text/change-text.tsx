import { formatChange, type PriceChange } from "@/market/price.ts";
import styles from "./change-text.module.css";

type ChangeTextProps = {
  change: PriceChange;
};

export function ChangeText({ change }: ChangeTextProps) {
  const text = formatChange(change);

  return (
    <span className={styles.change} data-direction={text.direction}>
      {text.amount} ({text.percent})
    </span>
  );
}
