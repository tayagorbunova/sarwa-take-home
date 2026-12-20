import { defineVersion, type ValuesOf, type Version } from "@/routes/lab/-switcher/controls.ts";
import { LabPage } from "@/routes/lab/-switcher/lab-page.tsx";
import { DataState, LIVE_CLOCK_CHOICES, LiveState, SessionsState, StressState } from "./states.tsx";
import { PERIOD_PLACES, PRICE_SIZES, STOCK_CHOICES, type StockTopLook } from "./stock-top.tsx";

const QUIET_CONTROLS = {
  stock: { kind: "choice", label: "Stock", options: STOCK_CHOICES, default: "AAPL" },
  clock: { kind: "choice", label: "Clock", options: LIVE_CLOCK_CHOICES, default: "regular hours" },
  priceSize: {
    kind: "choice",
    label: "Price size",
    options: PRICE_SIZES,
    default: "display small",
  },
  chartHeight: {
    kind: "number",
    label: "Chart height",
    min: 160,
    max: 400,
    step: 8,
    unit: "px",
    default: 248,
  },
  lineWidth: {
    kind: "number",
    label: "Line width",
    min: 1,
    max: 3,
    step: 0.25,
    unit: "px",
    default: 2,
  },
  fill: { kind: "choice", label: "Fill", options: ["none", "fade"], default: "none" },
  timeLabels: { kind: "choice", label: "Time labels", options: ["on", "off"], default: "on" },
  priceLabels: { kind: "choice", label: "Price labels", options: ["on", "off"], default: "on" },
  periods: { kind: "choice", label: "Periods", options: PERIOD_PLACES, default: "below" },
} as const;

type QuietValues = ValuesOf<typeof QUIET_CONTROLS>;

function lookFrom({
  stock: _stock,
  clock: _clock,
  fill,
  timeLabels,
  priceLabels,
  ...values
}: QuietValues): StockTopLook {
  return {
    ...values,
    fill: fill === "fade",
    timeLabels: timeLabels === "on",
    priceLabels: priceLabels === "on",
  };
}

const VERSIONS: [Version, ...Version[]] = [
  defineVersion({
    id: "quiet",
    name: "Quiet",
    controls: QUIET_CONTROLS,
    states: [
      {
        id: "live",
        name: "Live",
        render: (values) => (
          <LiveState symbol={values.stock} clock={values.clock} look={lookFrom(values)} />
        ),
      },
      {
        id: "sessions",
        name: "Sessions",
        render: (values) => <SessionsState look={lookFrom(values)} />,
      },
      {
        id: "data",
        name: "Data states",
        render: (values) => <DataState look={lookFrom(values)} />,
      },
      { id: "stress", name: "Stress", render: (values) => <StressState look={lookFrom(values)} /> },
    ],
  }),
];

export function StockPageLab() {
  return <LabPage lab="stock-page" title="Stock page top" versions={VERSIONS} />;
}
