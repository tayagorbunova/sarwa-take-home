import { ChangeText } from "@/market/change-text/change-text.tsx";
import { parsePrice } from "@/market/price.ts";
import { GalleryExample, GalleryExamples, GallerySection } from "./gallery-section.tsx";

const EXAMPLES = [
  { caption: "A gain", from: "326.57", to: "329.12" },
  { caption: "A loss", from: "326.57", to: "321.80" },
  { caption: "No change", from: "326.57", to: "326.57" },
  { caption: "A cent on a $1,000 stock keeps its sign", from: "1000.00", to: "1000.01" },
  { caption: "Stress: a five-figure change", from: "801667.53", to: "814013.21" },
] as const;

export function ChangeTextSection() {
  return (
    <GallerySection
      title="Change"
      description="How much a price moved, in dollars and as a percent, such as a stock’s change today. It’s green for a gain, red for a loss and grey for no change or while the connection is down, and the plus or minus sign shows the direction without colour. A narrow list shows the percent alone."
    >
      <GalleryExamples layout="row">
        {EXAMPLES.map((example) => (
          <GalleryExample key={example.caption} caption={example.caption}>
            <ChangeText
              change={{ from: parsePrice(example.from), to: parsePrice(example.to) }}
              format="amount and percent"
            />
          </GalleryExample>
        ))}
        <GalleryExample caption="Frozen while the connection is down: grey, with its sign kept">
          <ChangeText
            change={{ from: parsePrice("326.57"), to: parsePrice("329.12") }}
            format="amount and percent"
            isFrozen
          />
        </GalleryExample>
        <GalleryExample caption="The percent alone, for a narrow list">
          <ChangeText
            change={{ from: parsePrice("326.57"), to: parsePrice("329.12") }}
            format="percent"
          />
        </GalleryExample>
      </GalleryExamples>
    </GallerySection>
  );
}
