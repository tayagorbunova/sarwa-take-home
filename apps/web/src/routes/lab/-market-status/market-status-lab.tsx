import { defineVersion, type ValuesOf, type Version } from "@/routes/lab/-switcher/controls.ts";
import { LabPage } from "@/routes/lab/-switcher/lab-page.tsx";
import { ZONE_LABELS, ZONE_NAMES, ZONES } from "./clock-format.ts";
import { STOCK_PAGE_MOMENTS } from "./market-clock.ts";
import {
  type ClocksLook,
  EveryMomentState,
  LoadingState,
  SessionChangeState,
  STATUS_PLACES,
  StockPageState,
  StressState,
  YourTimeState,
} from "./states.tsx";

const ON_OFF = ["on", "off"] as const;

const CLOCKS_CONTROLS = {
  moment: {
    kind: "choice",
    label: "Moment",
    options: STOCK_PAGE_MOMENTS,
    default: "regular hours",
  },
  zone: { kind: "choice", label: "Your time zone", options: ZONE_NAMES, default: "this browser" },
  zoneLabel: { kind: "choice", label: "Your time as", options: ZONE_LABELS, default: "your time" },
  timeLeft: { kind: "choice", label: "Time left", options: ON_OFF, default: "on" },
  place: { kind: "choice", label: "Place", options: STATUS_PLACES, default: "top" },
} as const;

type ClocksValues = ValuesOf<typeof CLOCKS_CONTROLS>;

function lookFrom(values: ClocksValues): ClocksLook {
  return {
    zone: ZONES[values.zone],
    zoneLabel: values.zoneLabel,
    showsTimeLeft: values.timeLeft === "on",
  };
}

const VERSIONS: [Version, ...Version[]] = [
  defineVersion({
    id: "clocks",
    name: "Clocks",
    controls: CLOCKS_CONTROLS,
    states: [
      {
        id: "stock-page",
        name: "Stock page",
        render: (values) => (
          <StockPageState look={lookFrom(values)} moment={values.moment} place={values.place} />
        ),
      },
      {
        id: "every-moment",
        name: "Every moment",
        render: (values) => <EveryMomentState look={lookFrom(values)} />,
      },
      {
        id: "your-time",
        name: "Your time",
        render: (values) => <YourTimeState look={lookFrom(values)} />,
      },
      {
        id: "session-change",
        name: "Session change",
        render: (values) => <SessionChangeState look={lookFrom(values)} />,
      },
      {
        id: "loading",
        name: "Loading",
        render: (values) => <LoadingState look={lookFrom(values)} />,
      },
      {
        id: "stress",
        name: "Stress",
        render: (values) => <StressState look={lookFrom(values)} />,
      },
    ],
  }),
];

export function MarketStatusLab() {
  return <LabPage lab="market-status" title="Market status" versions={VERSIONS} />;
}
