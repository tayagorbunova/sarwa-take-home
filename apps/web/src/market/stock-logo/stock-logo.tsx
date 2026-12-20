import type { Stock } from "@sarwa-take-home/contracts";
import { logoSvg } from "./logos.ts";
import styles from "./stock-logo.module.css";

const GRAPHEMES = new Intl.Segmenter(undefined, { granularity: "grapheme" });

type StockLogoProps = Pick<Stock, "symbol" | "name">;

export function StockLogo({ symbol, name }: StockLogoProps) {
  const svg = logoSvg(symbol);

  if (svg === undefined) {
    return (
      <span aria-hidden="true" className={`${styles.logo} ${styles.monogram}`}>
        {GRAPHEMES.segment(name).containing(0)?.segment}
      </span>
    );
  }

  return (
    <span
      aria-hidden="true"
      className={`${styles.logo} ${styles.mark}`}
      dangerouslySetInnerHTML={{ __html: svg }}
    />
  );
}

export function LogoPlaceholder() {
  return <span aria-hidden="true" className={`${styles.logo} ${styles.placeholder}`} />;
}
