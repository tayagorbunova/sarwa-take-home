import { type ReactNode, useState } from "react";
import {
  type History,
  mockHistory,
  mockLastClose,
  mockSession,
  PERIODS,
  type Period,
} from "@/routes/lab/-mock/mock-history.ts";
import type { MockQuote } from "@/routes/lab/-mock/mock-market.ts";
import type { MockStock } from "@/routes/lab/-mock/stocks.ts";
import { cssVariables, pxToRem } from "@/routes/lab/-switcher/css-variables.ts";
import { FlashingPrice, Price } from "@/routes/lab/-stock-list/flashing-price.tsx";
import { changeDirection, formatChange, formatPrice } from "@/routes/lab/-stock-list/format.ts";
import scale from "@/routes/lab/-stock-list/scale.module.css";
import { StarButton } from "@/routes/lab/-stock-list/star-button.tsx";
import { identityTransitionName } from "@/routes/lab/-stock-list/identity-transition.ts";
import { StockLogo } from "@/routes/lab/-stock-list/stock-logo.tsx";
import { SegmentedControl } from "@/ui/segmented-control/segmented-control.tsx";
import { type ChartSelection, NO_SELECTION, PriceChart } from "./price-chart.tsx";
import {
  type ChangeLine,
  dayLines,
  periodLabel,
  periodName,
  pointLabel,
  pointSession,
  spokenChange,
} from "./readout.ts";
import styles from "./stock-top.module.css";
import { TextButton } from "./text-button.tsx";
import hidden from "./visually-hidden.module.css";

export const STOCK_CHOICES = ["AAPL", "LLY", "ABBV", "BRK.B"] as const;

export const PRICE_SIZES = ["headline", "display small", "display medium"] as const;

export const PERIOD_PLACES = ["above", "below"] as const;

export type HistoryStatus = "ready" | "loading" | "failed" | "empty";

export type StockTopLook = {
  priceSize: (typeof PRICE_SIZES)[number];
  chartHeight: number;
  lineWidth: number;
  fill: boolean;
  periods: (typeof PERIOD_PLACES)[number];
  timeLabels: boolean;
  priceLabels: boolean;
};

export const APPROVED_LOOK: StockTopLook = {
  priceSize: "display small",
  chartHeight: 248,
  lineWidth: 2,
  fill: false,
  periods: "below",
  timeLabels: true,
  priceLabels: true,
};

type StockTopProps = {
  look: StockTopLook;
  stock: MockStock;
  quote: MockQuote;
  clock: number;
  historyStatus: HistoryStatus;
  status?: ReactNode;
};

type ChartAreaProps = {
  status: Exclude<HistoryStatus, "ready">;
};

type ReadoutProps = {
  lines: readonly ChangeLine[];
  pointing: boolean;
  loading: boolean;
};

const FLASH_MS = 1000;

const PERIOD_OPTIONS = PERIODS.map((period) => ({ value: period, label: period }));

const CHART_MESSAGES: Record<ChartAreaProps["status"], string> = {
  loading: "Loading the chart…",
  failed: "Couldn’t load the chart",
  empty: "No price history yet",
};

function ChartArea({ status }: ChartAreaProps) {
  const messageClass = status === "loading" ? hidden.visuallyHidden : undefined;

  return (
    <div className={styles.chartArea} data-status={status}>
      <p role="status" className={messageClass}>
        {CHART_MESSAGES[status]}
      </p>
      {status === "failed" && <TextButton>Try again</TextButton>}
    </div>
  );
}

function Readout({ lines, pointing, loading }: ReadoutProps) {
  const labelClass = pointing ? styles.pointWhen : styles.when;

  return (
    <div className={styles.changes}>
      {loading && <span aria-hidden="true" className={styles.placeholder} />}
      {lines.map((line, index) => {
        const lineClass = index === 0 ? undefined : styles.extendedHours;

        return (
          <p key={index} className={lineClass}>
            <span className={scale[changeDirection(line.change)]}>
              {formatChange(line.change, "both")}
            </span>
            {line.label && (
              <>
                {" "}
                <span className={labelClass}>{line.label}</span>
              </>
            )}
          </p>
        );
      })}
    </div>
  );
}

function restingLines(
  period: Period,
  stock: MockStock,
  quote: MockQuote,
  baseline: number | null,
  clock: number,
): ChangeLine[] {
  if (period === "1D") {
    return dayLines(quote, mockSession(clock), mockLastClose(stock, clock), clock);
  }

  if (baseline === null) {
    return [];
  }

  return [{ change: { from: baseline, to: quote.price }, label: periodLabel(period) }];
}

function historyFor(
  status: HistoryStatus,
  stock: MockStock,
  livePrice: number,
  period: Period,
  clock: number,
): History | null {
  return status === "ready" ? mockHistory(stock, period, livePrice, clock) : null;
}

export function StockTop({ look, stock, quote, clock, historyStatus, status }: StockTopProps) {
  const [period, setPeriod] = useState<Period>("1D");
  const [selection, setSelection] = useState<ChartSelection>(NO_SELECTION);
  const [hasSwitchedPeriod, setHasSwitchedPeriod] = useState(false);

  const history = historyFor(historyStatus, stock, quote.price, period, clock);
  const isDay = period === "1D";
  const baseline = isDay ? quote.previousClose : (history?.points[0]?.price ?? null);
  const shownIndex = selection.hovered ?? selection.pinned;
  const shownPoint = shownIndex === null ? undefined : history?.points[shownIndex];
  const lines: ChangeLine[] =
    shownPoint && baseline !== null
      ? [
          {
            change: { from: baseline, to: shownPoint.price },
            label: pointSession(period, shownPoint),
          },
        ]
      : restingLines(period, stock, quote, baseline, clock);

  function choosePeriod(next: Period) {
    setPeriod(next);
    setSelection(NO_SELECTION);
    setHasSwitchedPeriod(true);
  }

  function describePoint(index: number) {
    const point = history?.points[index];

    if (!point || baseline === null) {
      return "";
    }

    const change = { from: baseline, to: point.price };

    return `${pointLabel(period, point)}, ${formatPrice(point.price)}, ${spokenChange(change)}`;
  }

  const periods = (
    <div className={styles.periods}>
      <SegmentedControl
        label="Chart period"
        options={PERIOD_OPTIONS}
        value={period}
        onValueChange={choosePeriod}
      />
    </div>
  );

  return (
    <section
      className={styles.top}
      data-price-size={look.priceSize}
      style={cssVariables({
        "--chart-height": pxToRem(look.chartHeight),
        "--line-width": `${look.lineWidth}px`,
      })}
    >
      <div
        className={styles.identity}
        style={{ viewTransitionName: identityTransitionName(quote.symbol) }}
      >
        <StockLogo symbol={quote.symbol} name={quote.name} />
        <div className={styles.names}>
          <div className={styles.nameRow}>
            <h1 dir="auto" translate="no" className={styles.name}>
              {quote.name}
            </h1>
            <div className={styles.star}>
              <StarButton symbol={quote.symbol} name={quote.name} />
            </div>
          </div>
          <span translate="no" className={styles.symbol}>
            {quote.symbol}
          </span>
        </div>
      </div>

      <div className={styles.quote}>
        <p className={styles.price}>
          {shownPoint && <Price price={shownPoint.price} />}
          {!shownPoint && <FlashingPrice quote={quote} flashMs={FLASH_MS} />}
        </p>
        <Readout
          lines={lines}
          pointing={shownPoint !== undefined}
          loading={historyStatus === "loading" && baseline === null}
        />
        {status}
      </div>

      {look.periods === "above" && periods}

      <div key={period} className={styles.chart} data-switched={hasSwitchedPeriod}>
        {history && baseline !== null && (
          <PriceChart
            label={`${quote.name} price chart, ${periodName(period)}`}
            summary={`From ${formatPrice(baseline)} to ${formatPrice(quote.price)}, ${spokenChange({ from: baseline, to: quote.price })}`}
            describePoint={describePoint}
            history={history}
            baseline={baseline}
            showBaseline={isDay}
            direction={changeDirection({ from: baseline, to: quote.price })}
            timeLabels={look.timeLabels}
            priceLabels={look.priceLabels}
            fill={look.fill}
            selection={selection}
            onSelectionChange={setSelection}
          />
        )}
        {historyStatus !== "ready" && <ChartArea status={historyStatus} />}
      </div>

      {look.periods === "below" && periods}
    </section>
  );
}
