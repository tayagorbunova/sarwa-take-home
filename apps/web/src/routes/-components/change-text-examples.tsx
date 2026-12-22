import { ChangeText } from "@/market/change-text/change-text.tsx";
import { toCents } from "@/market/price.ts";
import { GalleryExample, GalleryExamples } from "./gallery.tsx";

const RISE = { from: toCents("326.57"), to: toCents("329.12") };

const FALL = { from: toCents("326.57"), to: toCents("321.80") };

const NO_CHANGE = { from: toCents("326.57"), to: toCents("326.57") };

export function ChangeTextExamples() {
  return (
    <GalleryExamples layout="grid">
      <GalleryExample caption="Gain">
        <ChangeText change={RISE} format="amount and percent" />
      </GalleryExample>
      <GalleryExample caption="Loss">
        <ChangeText change={FALL} format="amount and percent" />
      </GalleryExample>
      <GalleryExample caption="No change">
        <ChangeText change={NO_CHANGE} format="amount and percent" />
      </GalleryExample>
      <GalleryExample caption="Connection down">
        <ChangeText change={RISE} format="amount and percent" isFrozen />
      </GalleryExample>
      <GalleryExample caption="Percent only">
        <ChangeText change={RISE} format="percent" />
      </GalleryExample>
    </GalleryExamples>
  );
}
