import { formatChange, type PriceChange } from "@/market/price.ts";
import styles from "./change-text.module.css";

type ChangeTextProps = {
  change: PriceChange;
  format: "amount and percent" | "percent";
  isFrozen?: boolean;
};

export function ChangeText({ change, format, isFrozen = false }: ChangeTextProps) {
  const text = formatChange(change);
  const shown = format === "percent" ? text.percent : `${text.amount} (${text.percent})`;

  return (
    <span
      dir="ltr"
      className={styles.change}
      data-direction={text.direction}
      data-frozen={isFrozen}
    >
      {shown}
    </span>
  );
}
