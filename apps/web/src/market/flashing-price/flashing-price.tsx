import { CaretDownIcon, CaretUpIcon } from "@phosphor-icons/react";
import { useState } from "react";
import { formatPrice } from "@/market/price.ts";
import styles from "./flashing-price.module.css";

type FlashingPriceProps = {
  price: number;
};

type Move = {
  direction: "up" | "down";
  count: number;
};

type Shown = {
  price: number;
  move: Move | undefined;
};

const CARETS = {
  up: CaretUpIcon,
  down: CaretDownIcon,
} as const;

export function FlashingPrice({ price }: FlashingPriceProps) {
  const [shown, setShown] = useState<Shown>({ price, move: undefined });
  const text = formatPrice(price);

  if (text !== formatPrice(shown.price)) {
    setShown({
      price,
      move: { direction: price > shown.price ? "up" : "down", count: (shown.move?.count ?? 0) + 1 },
    });
  }

  const Caret = CARETS[shown.move?.direction ?? "up"];

  return (
    <span key={shown.move?.count} className={styles.price} data-move={shown.move?.direction}>
      <Caret aria-hidden="true" className={styles.caret} />
      {text}
    </span>
  );
}
