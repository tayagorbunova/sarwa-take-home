import { useState } from "react";
import { FlashingPrice } from "@/market/flashing-price/flashing-price.tsx";
import { parsePrice } from "@/market/price.ts";
import { Button } from "@/ui/button/button.tsx";
import { GalleryExample, GalleryExamples, GallerySection } from "./gallery-section.tsx";
import styles from "./flashing-price-section.module.css";

const CENT = 10_000;

type PriceExampleProps = {
  start: string;
  isFrozen?: boolean;
};

function PriceExample({ start, isFrozen }: PriceExampleProps) {
  const [price, setPrice] = useState(() => parsePrice(start));

  return (
    <div className={styles.example}>
      <FlashingPrice price={price} isFrozen={isFrozen} />
      <div className={styles.buttons}>
        <Button onClick={() => setPrice(price + CENT)}>Up a cent</Button>
        <Button onClick={() => setPrice(price - CENT)}>Down a cent</Button>
      </div>
    </div>
  );
}

export function FlashingPriceSection() {
  return (
    <GallerySection
      title="Flashing price"
      description="A live price. When it changes, it flashes green with an up caret or red with a down caret for a second, so the direction never shows by colour alone. It doesn’t flash when it first appears. While the connection is down, it turns grey and doesn’t flash, since a change then comes from a list reload, not a live move. Press the buttons to move a price."
    >
      <GalleryExamples layout="row">
        <GalleryExample caption="Press a button to see it flash">
          <PriceExample start="326.65" />
        </GalleryExample>
        <GalleryExample caption="Frozen while the connection is down: grey, and a change doesn’t flash">
          <PriceExample start="326.65" isFrozen />
        </GalleryExample>
        <GalleryExample caption="Stress: a five-figure price">
          <PriceExample start="12345.68" />
        </GalleryExample>
      </GalleryExamples>
    </GallerySection>
  );
}
