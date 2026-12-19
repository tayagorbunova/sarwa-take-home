import { defineVersion, type Version } from "@/routes/lab/-switcher/controls.ts";
import { LabPage } from "@/routes/lab/-switcher/lab-page.tsx";
import { QUIET_CONTROLS } from "./quiet-list.tsx";
import { EmptyState, LiveState, LoadingState, RowStatesState, StressState } from "./states.tsx";

const VERSIONS: [Version, ...Version[]] = [
  defineVersion({
    id: "quiet",
    name: "Quiet",
    controls: QUIET_CONTROLS,
    states: [
      { id: "live", name: "Live", render: (values) => <LiveState values={values} /> },
      { id: "rows", name: "Row states", render: (values) => <RowStatesState values={values} /> },
      { id: "loading", name: "Loading", render: (values) => <LoadingState values={values} /> },
      { id: "empty", name: "Empty", render: () => <EmptyState /> },
      { id: "stress", name: "Stress", render: (values) => <StressState values={values} /> },
    ],
  }),
];

export function StockListLab() {
  return <LabPage lab="stock-list" title="Stock list" versions={VERSIONS} />;
}
