import type { ReactNode } from "react";
import type { MockQuote } from "@/routes/lab/-mock/mock-market.ts";
import type { Controls, ValuesOf } from "@/routes/lab/-switcher/controls.ts";
import { cssVariables, pxToRem } from "@/routes/lab/-switcher/css-variables.ts";
import { FlashingPrice } from "./flashing-price.tsx";
import {
  CHANGE_FORMATS,
  type ChangeFormat,
  changeDirection,
  formatChange,
  sinceClose,
} from "./format.ts";
import styles from "./quiet-list.module.css";
import scale from "./scale.module.css";
import { Sparkline } from "./sparkline.tsx";
import { identityTransitionName } from "./identity-transition.ts";
import { StarButton } from "./star-button.tsx";
import { LogoPlaceholder, StockLogo } from "./stock-logo.tsx";
import { sampleLine, trendShapeControls, trendShapeStyle } from "./trend-shape.ts";

export const QUIET_CONTROLS = {
  rowHeight: {
    kind: "number",
    label: "Row height",
    min: 52,
    max: 88,
    step: 2,
    unit: "px",
    default: 68,
  },
  change: { kind: "choice", label: "Change", options: CHANGE_FORMATS, default: "both" },
  trendLine: {
    kind: "choice",
    label: "Trend line",
    options: ["line", "fade", "area", "off"],
    default: "line",
  },
  flash: { kind: "number", label: "Flash", min: 0, max: 2000, step: 50, unit: "ms", default: 1000 },
  star: { kind: "choice", label: "Star", options: ["name", "end"], default: "name" },
  gainGreen: {
    kind: "choice",
    label: "Light green",
    options: ["bright chart", "pure", "current"],
    default: "bright chart",
  },
  ...trendShapeControls({ width: 96, height: 32 }),
} as const satisfies Controls;

export type QuietValues = ValuesOf<typeof QUIET_CONTROLS>;

export type RowLinkProps = {
  quote: MockQuote;
  className: string | undefined;
};

type QuietListProps = {
  values: QuietValues;
  quotes: readonly MockQuote[];
  renderLink?: (props: RowLinkProps) => ReactNode;
  frozen?: boolean;
};

type ChangeTextProps = {
  quote: MockQuote;
  format: ChangeFormat;
};

type QuietPlaceholdersProps = {
  values: QuietValues;
  label: string;
};

const PLACEHOLDER_WIDTHS = [
  { name: "5rem", price: "4rem", change: "6.5rem" },
  { name: "6.5rem", price: "4.5rem", change: "6rem" },
  { name: "4rem", price: "4rem", change: "6.5rem" },
  { name: "7.5rem", price: "4.5rem", change: "7rem" },
  { name: "5.5rem", price: "4rem", change: "6rem" },
  { name: "6rem", price: "4.5rem", change: "6.5rem" },
];

function listAttributes(values: QuietValues) {
  return {
    className: styles.list,
    "data-star": values.star,
    "data-gain-green": values.gainGreen,
    "data-trend": values.trendLine,
    style: trendShapeStyle(values),
  };
}

function ChangeText({ quote, format }: ChangeTextProps) {
  if (format !== "both") {
    return formatChange(sinceClose(quote), format);
  }

  return (
    <>
      <span className={styles.wide}>{formatChange(sinceClose(quote), "both")}</span>
      <span className={styles.narrow}>{formatChange(sinceClose(quote), "percent")}</span>
    </>
  );
}

function HashLink({ quote, className }: RowLinkProps) {
  return (
    <a href={`#${quote.symbol}`} dir="auto" translate="no" className={className}>
      {quote.name}
    </a>
  );
}

export function QuietList({ values, quotes, renderLink = HashLink, frozen }: QuietListProps) {
  return (
    <div className={styles.frame}>
      <ul role="list" data-frozen={frozen} {...listAttributes(values)}>
        {quotes.map((quote) => (
          <li
            key={quote.symbol}
            className={styles.row}
            style={{ minBlockSize: pxToRem(values.rowHeight) }}
          >
            <div
              className={styles.identityGroup}
              style={{ viewTransitionName: identityTransitionName(quote.symbol) }}
            >
              <div className={styles.logo}>
                <StockLogo symbol={quote.symbol} name={quote.name} />
              </div>

              <div className={styles.identity}>
                <div className={styles.title}>
                  {renderLink({ quote, className: styles.link })}
                  {values.star === "name" && (
                    <div className={styles.nameStar}>
                      <StarButton symbol={quote.symbol} name={quote.name} />
                    </div>
                  )}
                </div>
                <span translate="no" className={styles.symbol}>
                  {quote.symbol}
                </span>
              </div>
            </div>

            {values.trendLine !== "off" && (
              <div className={styles.trend}>
                <Sparkline
                  points={sampleLine(quote.points, values.lineInterval)}
                  direction={changeDirection(sinceClose(quote))}
                  kind={values.trendLine}
                />
              </div>
            )}

            <div className={styles.quote}>
              <span className={styles.price}>
                <FlashingPrice quote={quote} flashMs={values.flash} />
              </span>
              <span className={`${styles.change} ${scale[changeDirection(sinceClose(quote))]}`}>
                <ChangeText quote={quote} format={values.change} />
              </span>
            </div>

            {values.star === "end" && (
              <div className={styles.star}>
                <StarButton symbol={quote.symbol} name={quote.name} />
              </div>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}

export function QuietPlaceholders({ values, label }: QuietPlaceholdersProps) {
  return (
    <div className={styles.frame}>
      <div role="status" aria-label={label} {...listAttributes(values)}>
        {PLACEHOLDER_WIDTHS.map((widths, index) => (
          <div
            // oxlint-disable-next-line react/no-array-index-key -- placeholders never reorder
            key={index}
            aria-hidden="true"
            className={styles.row}
            style={{ minBlockSize: pxToRem(values.rowHeight) }}
          >
            <div className={styles.logo}>
              <LogoPlaceholder />
            </div>
            <div className={styles.identity}>
              <span
                className={styles.placeholder}
                style={cssVariables({ "--placeholder-width": widths.name })}
              />
              <span
                className={`${styles.placeholder} ${styles.symbol}`}
                style={cssVariables({ "--placeholder-width": "3rem" })}
              />
            </div>
            <div className={styles.quote}>
              <span
                className={styles.placeholder}
                style={cssVariables({ "--placeholder-width": widths.price })}
              />
              <span
                className={`${styles.placeholder} ${styles.change}`}
                style={cssVariables({ "--placeholder-width": widths.change })}
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function EmptyWatchlist() {
  return (
    <div className={styles.empty}>
      <p>No stocks yet</p>
      <p className={styles.emptyHint}>Star a stock to keep it here.</p>
    </div>
  );
}
