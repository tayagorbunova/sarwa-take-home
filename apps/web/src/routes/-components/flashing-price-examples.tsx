import { type ComponentProps, useEffect, useState } from "react";
import { FlashingPrice } from "@/market/flashing-price/flashing-price.tsx";
import { parsePrice } from "@/market/price.ts";
import { GalleryExample, GalleryExamples } from "./gallery.tsx";

const START = parsePrice("326.65");
const CENT = parsePrice("0.01");
const TICK_MS = 2000;

type TickingPriceProps = Pick<ComponentProps<typeof FlashingPrice>, "caretSide">;

function TickingPrice({ caretSide }: TickingPriceProps) {
  const [price, setPrice] = useState(START);

  useEffect(() => {
    const timer = setInterval(() => {
      setPrice((current) => current + (Math.random() < 0.5 ? CENT : -CENT));
    }, TICK_MS);

    return () => clearInterval(timer);
  }, []);

  return <FlashingPrice price={price} caretSide={caretSide} />;
}

export function FlashingPriceExamples() {
  return (
    <GalleryExamples layout="grid">
      <GalleryExample caption="Live">
        <TickingPrice />
      </GalleryExample>
      <GalleryExample caption="Caret after the price">
        <TickingPrice caretSide="end" />
      </GalleryExample>
      <GalleryExample caption="Connection down">
        <FlashingPrice price={START} isFrozen />
      </GalleryExample>
    </GalleryExamples>
  );
}
