import styles from "./colour-section.module.css";
import { GallerySection } from "./gallery-section.tsx";
import { TokenList, TokenRow } from "./token-list.tsx";

const COLOURS = [
  { name: "--color-text", use: "Text" },
  { name: "--color-text-muted", use: "Secondary text, such as captions and unselected options" },
  { name: "--color-text-inverse", use: "Text on an inverse surface" },
  { name: "--color-background", use: "The page" },
  { name: "--color-surface-soft", use: "A soft fill that groups controls" },
  {
    name: "--color-surface-soft-opaque",
    use: "The soft fill with nothing showing through, for what floats over the page",
  },
  { name: "--color-surface-inverse", use: "The selected option" },
  { name: "--color-border", use: "A hairline around something that would vanish without it" },
  {
    name: "--color-chart-gain",
    use: "A line for a gain, such as a trend line. A line needs 3:1, not text’s 4.5:1, so it can be brighter than the gain text.",
  },
  { name: "--color-chart-loss", use: "A line for a loss" },
  { name: "--color-chart-flat", use: "A line for no change" },
];

const FEEDBACK = [
  { name: "--color-feedback-gain", use: "A price that went up", sample: "+$1.24 (+0.38%)" },
  { name: "--color-feedback-loss", use: "A price that went down", sample: "−$0.75 (−0.23%)" },
];

export function ColourSection() {
  return (
    <GallerySection
      title="Colour"
      description="Ink at a few strengths over the page colour, plus green and red for gains and losses. Every colour has a light and a dark value, and switches with the theme."
    >
      <TokenList>
        {COLOURS.map((colour) => (
          <TokenRow
            key={colour.name}
            name={colour.name}
            detail={colour.use}
            sample={
              <span
                aria-hidden="true"
                className={styles.swatch}
                style={{ backgroundColor: `var(${colour.name})` }}
              />
            }
          />
        ))}
        {FEEDBACK.map((colour) => (
          <TokenRow
            key={colour.name}
            name={colour.name}
            detail={`${colour.use}, readable on the page and on the soft fill`}
            sample={
              <span className={styles.change} style={{ color: `var(${colour.name})` }}>
                {colour.sample}
              </span>
            }
          />
        ))}
      </TokenList>
    </GallerySection>
  );
}
