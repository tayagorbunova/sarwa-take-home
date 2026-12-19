import { defineVersion, type ValuesOf, type Version } from "@/routes/lab/-switcher/controls.ts";
import { LabPage } from "@/routes/lab/-switcher/lab-page.tsx";
import { VOLUME_FORMATS } from "./key-number-format.ts";
import { type KeyStatisticsLook, ROW_COLUMNS, ROW_LINES } from "./key-statistics.tsx";
import {
  EveryMomentState,
  FailedState,
  LoadingState,
  MOMENTS,
  StockPageState,
  StressState,
} from "./states.tsx";

const ROWS_CONTROLS = {
  moment: { kind: "choice", label: "Moment", options: MOMENTS, default: "regular hours" },
  columns: { kind: "choice", label: "Columns when wide", options: ROW_COLUMNS, default: "one" },
  lines: { kind: "choice", label: "Lines", options: ROW_LINES, default: "hairline" },
  volume: { kind: "choice", label: "Volume", options: VOLUME_FORMATS, default: "short" },
} as const;

type RowsValues = ValuesOf<typeof ROWS_CONTROLS>;

function lookFrom(values: RowsValues): KeyStatisticsLook {
  return { columns: values.columns, lines: values.lines, volumeFormat: values.volume };
}

const VERSIONS: [Version, ...Version[]] = [
  defineVersion({
    id: "rows",
    name: "Rows",
    controls: ROWS_CONTROLS,
    states: [
      {
        id: "stock-page",
        name: "Stock page",
        render: (values) => <StockPageState look={lookFrom(values)} moment={values.moment} />,
      },
      {
        id: "every-moment",
        name: "Every moment",
        render: (values) => <EveryMomentState look={lookFrom(values)} />,
      },
      {
        id: "loading",
        name: "Loading",
        render: (values) => <LoadingState look={lookFrom(values)} />,
      },
      {
        id: "failed",
        name: "Failed",
        render: (values) => <FailedState look={lookFrom(values)} />,
      },
      {
        id: "stress",
        name: "Stress",
        render: (values) => <StressState look={lookFrom(values)} />,
      },
    ],
  }),
];

export function KeyNumbersLab() {
  return <LabPage lab="key-numbers" title="Key numbers" versions={VERSIONS} />;
}
