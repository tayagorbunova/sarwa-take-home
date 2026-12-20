import { formatChange, type PriceChange } from "@/market/price.ts";
import styles from "./change-text.module.css";

type ChangeTextProps = {
  change: PriceChange;
  format: "amount and percent" | "percent";
};

export function ChangeText({ change, format }: ChangeTextProps) {
  const text = formatChange(change);
  const shown = format === "percent" ? text.percent : `${text.amount} (${text.percent})`;

  return (
    <span className={styles.change} data-direction={text.direction}>
      {shown}
    </span>
  );
}
