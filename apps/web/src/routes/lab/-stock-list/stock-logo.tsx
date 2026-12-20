import { logoSvg } from "@/market/stock-logo/logos.ts";
import styles from "./stock-logo.module.css";

const GRAPHEMES = new Intl.Segmenter(undefined, { granularity: "grapheme" });

type StockLogoProps = {
  symbol: string;
  name: string;
};

export function StockLogo({ symbol, name }: StockLogoProps) {
  const svg = logoSvg(symbol);

  if (!svg) {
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
  return <span aria-hidden="true" className={styles.logo} />;
}
