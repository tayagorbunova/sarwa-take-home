import { LogoPlaceholder, StockLogo } from "@/market/stock-logo/stock-logo.tsx";
import { GalleryExample, GalleryExamples } from "./gallery.tsx";

const EXAMPLES = [
  { caption: "Logo", symbol: "NVDA", name: "NVIDIA" },
  { caption: "Black logo, white in dark mode", symbol: "AAPL", name: "Apple" },
  { caption: "No logo", symbol: "BRK.B", name: "Berkshire Hathaway" },
] as const;

export function StockLogoExamples() {
  return (
    <GalleryExamples layout="grid">
      {EXAMPLES.map((example) => (
        <GalleryExample key={example.caption} caption={example.caption}>
          <StockLogo symbol={example.symbol} name={example.name} />
        </GalleryExample>
      ))}
      <GalleryExample caption="Loading">
        <LogoPlaceholder />
      </GalleryExample>
    </GalleryExamples>
  );
}
