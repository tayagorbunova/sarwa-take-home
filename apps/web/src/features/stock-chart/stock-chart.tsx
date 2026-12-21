import { type Period, periodSchema, type Quote } from "@sarwa-take-home/contracts";
import { useRef, useState } from "react";
import { formatPrice, parsePrice } from "@/market/price.ts";
import { m } from "@/paraglide/messages.js";
import { useAnnouncement } from "@/shared/use-announcement.ts";
import { useRefocusAfterFailure } from "@/shared/use-refocus-after-failure.ts";
import { Button } from "@/ui/button/button.tsx";
import { type ChartSelection, NO_SELECTION } from "@/ui/price-chart/chart-selection.ts";
import { PriceChart } from "@/ui/price-chart/price-chart.tsx";
import { SegmentedControl } from "@/ui/segmented-control/segmented-control.tsx";
import { VisuallyHidden } from "@/ui/visually-hidden/visually-hidden.tsx";
import { type ChartData, type ChartView, chartView } from "./chart-view.tsx";
import { PriceReadout, type PriceReadoutProps } from "./price-readout.tsx";
import styles from "./stock-chart.module.css";

export const CHART_KINDS = ["line", "candles"] as const;

export type ChartKind = (typeof CHART_KINDS)[number];

export type ChartStatus =
  { kind: "loading" } | { kind: "failed" } | { kind: "ready"; data: ChartData };

type StockChartProps = {
  name: string | undefined;
  quote: Quote | undefined;
  period: Period;
  onPeriodChange: (period: Period) => void;
  kind: ChartKind;
  onKindChange: (kind: ChartKind) => void;
  status: ChartStatus;
  now: number;
  isFrozen: boolean;
  onRetry: () => void;
};

type Shown = {
  view: string;
  fadesIn: boolean;
  selection: ChartSelection;
};

type Area =
  | { kind: "loading" }
  | { kind: "failed" }
  | { kind: "empty"; message: string }
  | { kind: "chart"; view: ChartView };

type PlotProps = {
  area: Area;
  fadesIn: boolean;
  selection: ChartSelection;
  onSelectionChange: (selection: ChartSelection) => void;
  onFadeEnd: () => void;
  onRetry: () => void;
  onFailureFocus: () => void;
};

const DOLLAR = parsePrice("1.00");

const CENT = parsePrice("0.01");

const WHOLE_DOLLARS = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 0,
});

const PERIOD_OPTIONS = periodSchema.options.map((period) => ({ value: period, label: period }));

const KIND_OPTIONS = [
  { value: "line", label: m.stock_chart_line() },
  { value: "candles", label: m.stock_chart_candles() },
] as const satisfies readonly { value: ChartKind; label: string }[];

function axisPrice(price: number, step: number) {
  return step >= DOLLAR ? WHOLE_DOLLARS.format(price / DOLLAR) : formatPrice(price);
}

function emptyMessage(period: Period, kind: ChartKind) {
  return period === "1D" && kind === "candles" ? m.stock_chart_no_trades() : m.stock_chart_empty();
}

function areaOf({ name, quote, period, kind, status, isFrozen }: StockChartProps): Area {
  if (status.kind === "failed") {
    return status;
  }

  if (status.kind === "loading" || name === undefined || quote === undefined) {
    return { kind: "loading" };
  }

  const content = chartView({ data: status.data, quote, name, isFrozen });

  if (content.kind === "empty") {
    return { kind: "empty", message: emptyMessage(period, kind) };
  }

  return content.kind === "outdated" ? { kind: "loading" } : content;
}

function baselineOf(area: Area): PriceReadoutProps["baseline"] {
  if (area.kind === "chart") {
    return { kind: "ready", price: area.view.startPrice };
  }

  return area.kind === "loading" ? area : { kind: "unavailable" };
}

function Plot({
  area,
  fadesIn,
  selection,
  onSelectionChange,
  onFadeEnd,
  onRetry,
  onFailureFocus,
}: PlotProps) {
  if (area.kind === "chart") {
    return (
      <div className={styles.chart} data-fades-in={fadesIn} onAnimationEnd={onFadeEnd}>
        <PriceChart
          {...area.view.chart}
          formatPrice={axisPrice}
          smallestPriceStep={CENT}
          selection={selection}
          onSelectionChange={onSelectionChange}
        />
      </div>
    );
  }

  if (area.kind === "failed") {
    return (
      <div className={styles.message} onFocus={onFailureFocus}>
        <p>{m.stock_chart_failed()}</p>
        <Button onClick={onRetry}>{m.try_again()}</Button>
      </div>
    );
  }

  if (area.kind === "empty") {
    return (
      <div className={styles.message}>
        <p>{area.message}</p>
      </div>
    );
  }

  return (
    <div className={styles.loading}>
      <VisuallyHidden>{m.stock_chart_loading()}</VisuallyHidden>
    </div>
  );
}

export function StockChart(props: StockChartProps) {
  const { quote, period, onPeriodChange, kind, onKindChange, now, isFrozen, onRetry } = props;
  const view = `${period} ${kind}`;
  const [shown, setShown] = useState<Shown>({ view, fadesIn: false, selection: NO_SELECTION });
  const plotRef = useRef<HTMLDivElement>(null);
  const area = areaOf(props);
  const isFailed = area.kind === "failed";
  const announcement = useAnnouncement(isFailed ? m.stock_chart_failed() : "");
  const rememberFailureFocus = useRefocusAfterFailure(plotRef, isFailed);

  if (shown.view !== view) {
    setShown({ view, fadesIn: true, selection: NO_SELECTION });
  }

  const pointedIndex = shown.selection.hovered ?? shown.selection.pinned;
  const pointed =
    area.kind === "chart" && pointedIndex !== null ? area.view.pointed(pointedIndex) : undefined;

  function select(next: ChartSelection) {
    setShown({ ...shown, selection: next });
  }

  function settle() {
    setShown((current) => ({ ...current, fadesIn: false }));
  }

  function retry() {
    plotRef.current?.focus();
    onRetry();
  }

  return (
    <div className={styles.stockChart}>
      <PriceReadout
        quote={quote}
        period={period}
        baseline={baselineOf(area)}
        pointed={pointed}
        now={now}
        isFrozen={isFrozen}
      />
      <VisuallyHidden>
        <span role="status">{announcement}</span>
      </VisuallyHidden>
      <div key={view} ref={plotRef} tabIndex={-1} className={styles.plot}>
        <Plot
          area={area}
          fadesIn={shown.fadesIn}
          onFadeEnd={settle}
          selection={shown.selection}
          onSelectionChange={select}
          onRetry={retry}
          onFailureFocus={rememberFailureFocus}
        />
      </div>
      <div className={styles.controls}>
        <SegmentedControl
          label={m.stock_chart_period_label()}
          options={PERIOD_OPTIONS}
          value={period}
          onValueChange={onPeriodChange}
        />
        <SegmentedControl
          label={m.stock_chart_kind_label()}
          options={KIND_OPTIONS}
          value={kind}
          onValueChange={onKindChange}
        />
      </div>
    </div>
  );
}
