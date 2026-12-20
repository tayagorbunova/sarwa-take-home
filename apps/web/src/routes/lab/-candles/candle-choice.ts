import { createContext, use } from "react";
import type { CandleLength } from "@/routes/lab/-mock/mock-candles.ts";
import type { Period } from "@/routes/lab/-mock/mock-history.ts";
import type { CandleLook } from "@/routes/lab/-stock-page/candle-marks.tsx";
import type { ChartChoice, OhlcPlace, SwitchPlace } from "@/routes/lab/-stock-page/stock-top.tsx";
import { chooseChartKind, useChartKind } from "./chart-kind.ts";

export const DENSITIES = ["fewer", "standard", "more"] as const;

export type Density = (typeof DENSITIES)[number];

export type CandleSettings = {
  candles: CandleLook;
  density: Density;
  ohlc: OhlcPlace;
  switchPlace: SwitchPlace;
};

const LENGTHS: Record<Density, Record<Period, CandleLength>> = {
  fewer: {
    "1D": "1 hr",
    "1W": "4 hr",
    "1M": "1 day",
    "3M": "1 week",
    "1Y": "1 month",
    "5Y": "1 month",
  },
  standard: {
    "1D": "30 min",
    "1W": "2 hr",
    "1M": "1 day",
    "3M": "1 day",
    "1Y": "1 week",
    "5Y": "1 month",
  },
  more: {
    "1D": "15 min",
    "1W": "1 hr",
    "1M": "4 hr",
    "3M": "1 day",
    "1Y": "1 day",
    "5Y": "1 week",
  },
};

export const APPROVED_CANDLES: CandleSettings = {
  candles: { bodyShare: 70, wickWidth: 1, dimOthers: false },
  density: "standard",
  ohlc: "box by the cursor",
  switchPlace: "period row",
};

export const CandleSettingsContext = createContext<CandleSettings | null>(null);

export function useChartChoice(): ChartChoice | undefined {
  const settings = use(CandleSettingsContext);
  const kind = useChartKind();

  if (!settings) {
    return undefined;
  }

  return {
    kind,
    onKindChange: chooseChartKind,
    candles: settings.candles,
    lengths: LENGTHS[settings.density],
    ohlc: settings.ohlc,
    switchPlace: settings.switchPlace,
  };
}
