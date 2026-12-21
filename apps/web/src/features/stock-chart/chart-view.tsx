import type {
  Candle,
  CandleHistory,
  ChartPeriod,
  HistoryPoint,
  Period,
  Quote,
  TradingDay,
} from "@sarwa-take-home/contracts";
import type { LoadedHistory } from "@/market/live-tip.ts";
import {
  formatChange,
  formatPrice,
  formatUnsignedPercent,
  parsePrice,
  type PriceChange,
} from "@/market/price.ts";
import { m } from "@/paraglide/messages.js";
import type { ChartTone, PriceChartProps } from "@/ui/price-chart/price-chart.tsx";
import { candleAxis, lineAxis } from "./chart-axis.ts";
import { candleTime, pointTime } from "./chart-time.ts";
import styles from "./chart-view.module.css";
import { type PointedPrice, sessionLabel } from "./change-lines.ts";

export type ChartData =
  { kind: "line"; history: LoadedHistory } | { kind: "candles"; candles: CandleHistory };

export type ChartView = {
  chart: Pick<
    PriceChartProps,
    "label" | "summary" | "describePoint" | "series" | "domain" | "timeMarks" | "baseline"
  >;
  startPrice: string;
  pointed: (index: number) => PointedPrice | undefined;
};

export type ChartContent =
  { kind: "empty" } | { kind: "outdated" } | { kind: "chart"; view: ChartView };

type ViewSource = {
  data: ChartData;
  quote: Quote;
  name: string;
  isFrozen: boolean;
};

type CandleBoxProps = {
  time: string;
  candle: Candle;
};

const PERIOD_NAMES: Readonly<Record<Period, () => string>> = {
  "1D": m.stock_chart_1_day,
  "1W": m.stock_chart_1_week,
  "1M": m.stock_chart_1_month,
  "3M": m.stock_chart_3_months,
  "1Y": m.stock_chart_1_year,
  "5Y": m.stock_chart_5_years,
};

const CANDLE_PARTS = [
  { key: "open", label: m.stock_chart_open },
  { key: "high", label: m.stock_chart_high },
  { key: "low", label: m.stock_chart_low },
  { key: "close", label: m.stock_chart_close },
] as const satisfies readonly { key: keyof Candle; label: () => string }[];

function priceText(price: string) {
  return formatPrice(parsePrice(price));
}

function CandleBox({ time, candle }: CandleBoxProps) {
  return (
    <>
      <p className={styles.boxTime}>{time}</p>
      <dl className={styles.boxParts}>
        {CANDLE_PARTS.map((part) => (
          <div key={part.key} className={styles.boxPart}>
            <dt>{part.label()}</dt>
            <dd>{priceText(candle[part.key])}</dd>
          </div>
        ))}
      </dl>
    </>
  );
}

function changeBetween(from: string, to: string): PriceChange {
  return { from: parsePrice(from), to: parsePrice(to) };
}

function spokenChange(change: PriceChange) {
  const direction = formatChange(change).direction;
  const percent = formatUnsignedPercent(change);

  if (direction === "flat") {
    return m.stock_chart_unchanged();
  }

  return direction === "gain" ? m.stock_chart_up({ percent }) : m.stock_chart_down({ percent });
}

function toneOf(change: PriceChange, isFrozen: boolean): ChartTone {
  return isFrozen ? "flat" : formatChange(change).direction;
}

function dayBaseline(day: TradingDay, quote: Quote) {
  const session = quote.regularSession;

  if (session.date === day.date) {
    return session.previousClose;
  }

  return session.date < day.date && session.close !== null ? session.close : undefined;
}

function startPriceOf(chart: ChartPeriod, quote: Quote, firstPrice: string) {
  return chart.period === "1D" ? dayBaseline(chart.day, quote) : firstPrice;
}

function measuredFrom(
  chart: ChartPeriod,
  quote: Quote,
  startPrice: string,
  isAfterClose: (regularClose: number) => boolean,
) {
  const session = quote.regularSession;

  if (
    chart.period === "1D" &&
    session.date === chart.day.date &&
    session.close !== null &&
    isAfterClose(chart.day.regularClose)
  ) {
    return session.close;
  }

  return startPrice;
}

function namesSessions(period: Period) {
  return period === "1D" || period === "1W";
}

function sharedChart({ quote, name }: ViewSource, period: Period, startPrice: string) {
  return {
    label: m.stock_chart_label({ name, period: PERIOD_NAMES[period]() }),
    summary: m.stock_chart_summary({
      from: priceText(startPrice),
      to: priceText(quote.price),
      change: spokenChange(changeBetween(startPrice, quote.price)),
    }),
    baseline: period === "1D" ? parsePrice(startPrice) : undefined,
  };
}

function lineChart(source: ViewSource, history: LoadedHistory, startPrice: string): ChartView {
  const { quote, isFrozen } = source;
  const period = history.period;
  const points = history.points;
  const axis = lineAxis(
    history,
    points.map((point) => point.time),
  );
  const range = history.liveRange;

  function pointed(index: number): PointedPrice | undefined {
    const point = points[index];

    if (point === undefined) {
      return undefined;
    }

    return {
      price: point.price,
      from: measuredFrom(history, quote, startPrice, (regularClose) => point.time > regularClose),
      session: namesSessions(period) ? point.session : undefined,
    };
  }

  function when(point: HistoryPoint, session: string | undefined) {
    const time = pointTime(period, point.time);

    return session === undefined ? time : m.stock_chart_session_time({ session, time });
  }

  function describePoint(index: number) {
    const point = points[index];
    const shown = pointed(index);

    if (point === undefined || shown === undefined) {
      return "";
    }

    return m.stock_chart_spoken_point({
      time: when(point, sessionLabel(shown.session)),
      price: priceText(point.price),
      change: spokenChange(changeBetween(shown.from, point.price)),
    });
  }

  function timeTag(index: number) {
    const point = points[index];

    return point === undefined ? "" : pointTime(period, point.time);
  }

  return {
    startPrice,
    pointed,
    chart: {
      ...sharedChart(source, period, startPrice),
      describePoint,
      series: {
        kind: "line",
        points: points.map((point, index) => ({
          at: axis.place(point.time, index),
          price: parsePrice(point.price),
        })),
        liveRange: range && [parsePrice(range.low.price), parsePrice(range.high.price)],
        tone: toneOf(changeBetween(startPrice, quote.price), isFrozen),
        timeTag,
      },
      domain: axis.domain,
      timeMarks: axis.marks,
    },
  };
}

function lineView(source: ViewSource, history: LoadedHistory): ChartContent {
  const first = history.points[0];

  if (first === undefined) {
    return { kind: "empty" };
  }

  const startPrice = startPriceOf(history, source.quote, first.price);

  if (startPrice === undefined) {
    return { kind: "outdated" };
  }

  return { kind: "chart", view: lineChart(source, history, startPrice) };
}

function candlesChart(source: ViewSource, history: CandleHistory, startPrice: string): ChartView {
  const { quote, isFrozen } = source;
  const candles = history.candles;
  const axis = candleAxis(
    history,
    candles.map((candle) => candle.time),
  );

  function fromOf(candle: Candle) {
    return measuredFrom(history, quote, startPrice, (regularClose) => candle.time >= regularClose);
  }

  function timeOf(candle: Candle) {
    return candleTime(history.length, candle.time);
  }

  function pointed(index: number): PointedPrice | undefined {
    const candle = candles[index];

    return candle && { price: candle.close, from: fromOf(candle) };
  }

  function describePoint(index: number) {
    const candle = candles[index];

    if (candle === undefined) {
      return "";
    }

    return m.stock_chart_spoken_candle({
      time: timeOf(candle),
      open: priceText(candle.open),
      high: priceText(candle.high),
      low: priceText(candle.low),
      close: priceText(candle.close),
      change: spokenChange(changeBetween(fromOf(candle), candle.close)),
    });
  }

  function box(index: number) {
    const candle = candles[index];

    return candle && <CandleBox time={timeOf(candle)} candle={candle} />;
  }

  return {
    startPrice,
    pointed,
    chart: {
      ...sharedChart(source, history.period, startPrice),
      describePoint,
      series: {
        kind: "candles",
        candles: candles.map((candle, index) => ({
          start: axis.place(candle.time, index),
          open: parsePrice(candle.open),
          high: parsePrice(candle.high),
          low: parsePrice(candle.low),
          close: parsePrice(candle.close),
        })),
        colouring: isFrozen ? "grey" : "by direction",
        slot: axis.slot,
        box,
      },
      domain: axis.domain,
      timeMarks: axis.marks,
    },
  };
}

function candlesView(source: ViewSource, history: CandleHistory): ChartContent {
  const first = history.candles[0];

  if (first === undefined) {
    return { kind: "empty" };
  }

  const startPrice = startPriceOf(history, source.quote, first.open);

  if (startPrice === undefined) {
    return { kind: "outdated" };
  }

  return { kind: "chart", view: candlesChart(source, history, startPrice) };
}

export function chartView(source: ViewSource): ChartContent {
  if (source.data.kind === "line") {
    return lineView(source, source.data.history);
  }

  return candlesView(source, source.data.candles);
}
