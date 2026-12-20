import { StockLogo } from "@/market/stock-logo/stock-logo.tsx";
import { GalleryExample, GalleryExamples, GallerySection } from "./gallery-section.tsx";

const EXAMPLES = [
  { caption: "A logo in its brand colour", symbol: "NVDA", name: "NVIDIA" },
  { caption: "A logo in several colours", symbol: "MSFT", name: "Microsoft" },
  { caption: "A black logo, white in dark mode", symbol: "AAPL", name: "Apple" },
  { caption: "No logo: the name’s first letter", symbol: "BRK.B", name: "Berkshire Hathaway" },
  {
    caption: "Stress: a first letter with an accent mark",
    symbol: "SKODA",
    name: "S\u030Ckoda Auto",
  },
  { caption: "Stress: a name in Japanese", symbol: "TOELY", name: "東京エレクトロン" },
] as const;

export function StockLogoSection() {
  return (
    <GallerySection
      title="Stock logo"
      description="A stock’s logo in full colour on a soft circle. A stock without a logo shows the first letter of its name instead. It’s only a picture: screen readers skip it, because the stock’s name is always written beside it."
    >
      <GalleryExamples layout="row">
        {EXAMPLES.map((example) => (
          <GalleryExample key={example.caption} caption={example.caption}>
            <StockLogo symbol={example.symbol} name={example.name} />
          </GalleryExample>
        ))}
      </GalleryExamples>
    </GallerySection>
  );
}
