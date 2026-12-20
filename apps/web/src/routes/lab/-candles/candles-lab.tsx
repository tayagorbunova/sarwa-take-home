import { Outlet } from "@tanstack/react-router";
import { LabAppContext } from "@/routes/lab/-layout/lab-app.ts";
import { Framed } from "@/routes/lab/-layout/layout-lab.tsx";
import { OHLC_PLACES, SWITCH_PLACES } from "@/routes/lab/-stock-page/stock-top.tsx";
import { defineVersion, type ValuesOf, type Version } from "@/routes/lab/-switcher/controls.ts";
import { LabPage } from "@/routes/lab/-switcher/lab-page.tsx";
import { CandleSettingsContext, DENSITIES } from "./candle-choice.ts";

const NAV_WIDTH = 14;

const MOVE_MS = 400;

const WICK_WIDTH = 1;

const HOVER_EFFECTS = ["cursor only", "dim the others"] as const;

const CONTROLS = {
  bodyShare: {
    kind: "number",
    label: "Candle width",
    min: 30,
    max: 90,
    step: 5,
    unit: "%",
    default: 70,
  },
  density: {
    kind: "choice",
    label: "Candles",
    options: DENSITIES,
    default: "standard",
  },
  ohlc: {
    kind: "choice",
    label: "Prices on hover",
    options: OHLC_PLACES,
    default: "box by the cursor",
  },
  switchPlace: {
    kind: "choice",
    label: "Switch",
    options: SWITCH_PLACES,
    default: "period row",
  },
  hover: {
    kind: "choice",
    label: "Hover",
    options: HOVER_EFFECTS,
    default: "cursor only",
  },
} as const;

type CandleAppProps = {
  values: ValuesOf<typeof CONTROLS>;
};

function CandleApp({ values }: CandleAppProps) {
  const settings = {
    candles: {
      bodyShare: values.bodyShare,
      wickWidth: WICK_WIDTH,
      dimOthers: values.hover === "dim the others",
    },
    density: values.density,
    ohlc: values.ohlc,
    switchPlace: values.switchPlace,
  };

  return (
    <LabAppContext value="/lab/candles">
      <CandleSettingsContext value={settings}>
        <Framed navWidth={NAV_WIDTH} moveMs={MOVE_MS}>
          <Outlet />
        </Framed>
      </CandleSettingsContext>
    </LabAppContext>
  );
}

const VERSIONS: [Version, ...Version[]] = [
  defineVersion({
    id: "classic",
    name: "Classic",
    controls: CONTROLS,
    states: [{ id: "app", name: "App", render: (values) => <CandleApp values={values} /> }],
  }),
];

export function CandlesLab() {
  return <LabPage lab="candles" title="Candles chart" versions={VERSIONS} />;
}
