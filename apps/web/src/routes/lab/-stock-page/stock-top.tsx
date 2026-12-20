import { type ReactNode, useState } from "react";
import {
  type Candle,
  type CandleLength,
  type LivePrice,
  mockCandles,
} from "@/routes/lab/-mock/mock-candles.ts";
import {
  type HistoryPoint,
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
import type { CandleLook } from "./candle-marks.tsx";
import { candleTime } from "./candle-time.ts";
import {
  type ChartSelection,
  type ChartSeries,
  NO_SELECTION,
  type PointBox,
  PriceChart,
} from "./price-chart.tsx";
import {
  type ChangeLine,
  dayLines,
  periodLabel,
  periodName,
  pointLabel,
  pointSession,
  pointTime,
  spokenChange,
} from "./readout.ts";
import styles from "./stock-top.module.css";
import { TextButton } from "./text-button.tsx";
import hidden from "./visually-hidden.module.css";

export const STOCK_CHOICES = ["AAPL", "LLY", "ABBV", "BRK.B"] as const;

export const PRICE_SIZES = ["headline", "display small", "display medium"] as const;

export const PERIOD_PLACES = ["above", "below"] as const;

export type HistoryStatus = "ready" | "loading" | "failed" | "empty";

export type ChartKind = "line" | "candles";

export const OHLC_PLACES = ["box in the corner", "box by the cursor", "under the price"] as const;

export type OhlcPlace = (typeof OHLC_PLACES)[number];

export const SWITCH_PLACES = ["period row", "above the chart"] as const;

export type SwitchPlace = (typeof SWITCH_PLACES)[number];

export type ChartChoice = {
  kind: ChartKind;
  onKindChange: (kind: ChartKind) => void;
  candles: CandleLook;
  lengths: Record<Period, CandleLength>;
  ohlc: OhlcPlace;
  switchPlace: SwitchPlace;
};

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
  chart?: ChartChoice;
  frozen?: boolean;
  priceLoading?: boolean;
};

type ChartAreaProps = {
  status: Exclude<HistoryStatus, "ready">;
};

type ReadoutProps = {
  lines: readonly ChangeLine[];
  pointing: boolean;
  loading: boolean;
  detail?: ReactNode;
};

type OhlcProps = {
  candle: Candle;
  layout: "box" | "line";
  time?: string;
};

const FLASH_MS = 1000;

const PERIOD_OPTIONS = PERIODS.map((period) => ({ value: period, label: period }));

const KIND_OPTIONS = [
  { value: "line", label: "Line" },
  { value: "candles", label: "Candles" },
] as const satisfies readonly { value: ChartKind; label: string }[];

const OHLC_PARTS = [
  { key: "open", label: "Open" },
  { key: "high", label: "High" },
  { key: "low", label: "Low" },
  { key: "price", label: "Close" },
] as const satisfies readonly { key: keyof Candle; label: string }[];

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

function Ohlc({ candle, layout, time }: OhlcProps) {
  return (
    <>
      {time && <p className={styles.ohlcTime}>{time}</p>}
      <dl className={layout === "box" ? styles.ohlcBox : styles.ohlcLine}>
        {OHLC_PARTS.map((part) => (
          <div key={part.key} className={styles.ohlcPart}>
            <dt>{part.label}</dt>
            <dd>{formatPrice(candle[part.key])}</dd>
          </div>
        ))}
      </dl>
    </>
  );
}

function Readout({ lines, pointing, loading, detail }: ReadoutProps) {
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
      {detail}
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

type SeriesSource = {
  status: HistoryStatus;
  stock: MockStock;
  live: LivePrice;
  period: Period;
  clock: number;
  fill: boolean;
  chart: ChartChoice | undefined;
};

function seriesFor({
  status,
  stock,
  live,
  period,
  clock,
  fill,
  chart,
}: SeriesSource): ChartSeries | null {
  if (status !== "ready") {
    return null;
  }

  if (chart?.kind === "candles") {
    return {
      kind: "candles",
      history: mockCandles(stock, period, chart.lengths[period], live, clock),
      look: chart.candles,
    };
  }

  return {
    kind: "line",
    history: mockHistory(stock, period, live.price, clock, live.range),
    fill,
  };
}

function firstPrice(series: ChartSeries | null) {
  if (series?.kind === "candles") {
    return series.history.points[0]?.open ?? null;
  }

  return series?.history.points[0]?.price ?? null;
}

const BOX_PLACES: Partial<Record<OhlcPlace, PointBox["place"]>> = {
  "box in the corner": "corner",
  "box by the cursor": "cursor",
};

function boxFor(ohlc: OhlcPlace | undefined, render: PointBox["render"]): PointBox | undefined {
  const place = ohlc === undefined ? undefined : BOX_PLACES[ohlc];

  return place ? { place, render } : undefined;
}

function candleAt(series: ChartSeries | null, index: number | null) {
  return series?.kind === "candles" && index !== null ? series.history.points[index] : undefined;
}

export function StockTop({
  look,
  stock,
  quote,
  clock,
  historyStatus,
  status,
  chart,
  frozen,
  priceLoading,
}: StockTopProps) {
  const [period, setPeriod] = useState<Period>("1D");
  const [selection, setSelection] = useState<ChartSelection>(NO_SELECTION);
  const [hasSwitchedPeriod, setHasSwitchedPeriod] = useState(false);

  const series = seriesFor({
    status: historyStatus,
    stock,
    live: quote,
    period,
    clock,
    fill: look.fill,
    chart,
  });
  const isDay = period === "1D";
  const baseline = isDay ? quote.previousClose : firstPrice(series);
  const shownIndex = selection.hovered ?? selection.pinned;
  const points: readonly HistoryPoint[] = series?.history.points ?? [];
  const shownPoint = shownIndex === null ? undefined : points[shownIndex];
  const shownCandle = candleAt(series, shownIndex);
  const detail =
    shownCandle && chart?.ohlc === "under the price" ? (
      <Ohlc candle={shownCandle} layout="line" />
    ) : undefined;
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

  function chooseKind(next: ChartKind) {
    chart?.onKindChange(next);
    setSelection(NO_SELECTION);
    setHasSwitchedPeriod(true);
  }

  function timeTag(index: number) {
    const candle = candleAt(series, index);
    const point = points[index];

    if (candle && chart) {
      return candleTime(period, chart.lengths[period], candle);
    }

    return point ? pointTime(period, point) : "";
  }

  function describePoint(index: number) {
    const point = points[index];
    const candle = candleAt(series, index);

    if (!point || baseline === null) {
      return "";
    }

    const change = spokenChange({ from: baseline, to: point.price });

    if (candle) {
      return `${timeTag(index)}, open ${formatPrice(candle.open)}, high ${formatPrice(candle.high)}, low ${formatPrice(candle.low)}, close ${formatPrice(candle.price)}, ${change}`;
    }

    return `${pointLabel(period, point)}, ${formatPrice(point.price)}, ${change}`;
  }

  function pointBox(index: number) {
    const candle = candleAt(series, index);

    return candle ? <Ohlc candle={candle} layout="box" time={timeTag(index)} /> : undefined;
  }

  const kindSwitch = chart && (
    <SegmentedControl
      label="Chart type"
      options={KIND_OPTIONS}
      value={chart.kind}
      onValueChange={chooseKind}
    />
  );

  const periods = (
    <div className={styles.periods}>
      <SegmentedControl
        label="Chart period"
        options={PERIOD_OPTIONS}
        value={period}
        onValueChange={choosePeriod}
      />
      {chart?.switchPlace === "period row" && kindSwitch}
    </div>
  );

  return (
    <section
      className={styles.top}
      data-frozen={frozen}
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
          {priceLoading && <span aria-hidden="true" className={styles.pricePlaceholder} />}
          {!priceLoading && shownPoint && <Price price={shownPoint.price} />}
          {!priceLoading && !shownPoint && <FlashingPrice quote={quote} flashMs={FLASH_MS} />}
        </p>
        <Readout
          lines={lines}
          pointing={shownPoint !== undefined}
          loading={historyStatus === "loading" && baseline === null}
          detail={detail}
        />
        {status}
      </div>

      {look.periods === "above" && periods}

      {chart?.switchPlace === "above the chart" && (
        <div className={styles.chartBar}>{kindSwitch}</div>
      )}

      <div
        key={`${period}-${chart?.kind ?? "line"}`}
        className={styles.chart}
        data-switched={hasSwitchedPeriod}
      >
        {series && baseline !== null && (
          <PriceChart
            label={`${quote.name} price chart, ${periodName(period)}`}
            summary={`From ${formatPrice(baseline)} to ${formatPrice(quote.price)}, ${spokenChange({ from: baseline, to: quote.price })}`}
            describePoint={describePoint}
            timeTag={timeTag}
            pointBox={series.kind === "candles" ? boxFor(chart?.ohlc, pointBox) : undefined}
            series={series}
            baseline={baseline}
            showBaseline={isDay}
            direction={changeDirection({ from: baseline, to: quote.price })}
            timeLabels={look.timeLabels}
            priceLabels={look.priceLabels}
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
