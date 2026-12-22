import { CaretDownIcon, CaretUpIcon } from "@phosphor-icons/react";
import { useState } from "react";
import { formatPrice } from "@/market/price.ts";
import styles from "./flashing-price.module.css";

type FlashingPriceProps = {
  price: number;
  isFrozen?: boolean;
  caretSide?: "start" | "end";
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

function nextMove(shown: Shown, price: number): Move {
  return { direction: price > shown.price ? "up" : "down", count: (shown.move?.count ?? 0) + 1 };
}

export function FlashingPrice({
  price,
  isFrozen = false,
  caretSide = "start",
}: FlashingPriceProps) {
  const [shown, setShown] = useState<Shown>({ price, move: undefined });
  const text = formatPrice(price);

  if (text !== formatPrice(shown.price)) {
    setShown({ price, move: isFrozen ? undefined : nextMove(shown, price) });
  }

  const Caret = CARETS[shown.move?.direction ?? "up"];

  return (
    <span
      key={shown.move?.count}
      className={styles.price}
      data-move={shown.move?.direction}
      data-frozen={isFrozen}
      data-caret-side={caretSide}
    >
      <Caret aria-hidden="true" weight="bold" className={styles.caret} />
      {text}
    </span>
  );
}
