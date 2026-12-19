import { useState } from "react";
import type { MockQuote } from "@/routes/lab/-mock/mock-market.ts";
import styles from "./flashing-price.module.css";
import { formatPrice } from "./format.ts";

type FlashingPriceProps = {
  quote: MockQuote;
  flashMs: number;
};

export function FlashingPrice({ quote, flashMs }: FlashingPriceProps) {
  const [moveAtMount] = useState(quote.lastMove?.id);
  const move = quote.lastMove;

  if (flashMs === 0 || move === null || move.id === moveAtMount) {
    return <span className={styles.price}>{formatPrice(quote.price)}</span>;
  }

  return (
    <span
      key={move.id}
      className={`${styles.price} ${styles[move.direction]}`}
      style={{ animationDuration: `${flashMs}ms` }}
    >
      {formatPrice(quote.price)}
    </span>
  );
}
