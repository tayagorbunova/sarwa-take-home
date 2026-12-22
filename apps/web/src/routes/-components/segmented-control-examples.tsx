import { ChartLineIcon, ListIcon } from "@phosphor-icons/react";
import { useState } from "react";
import { SegmentedControl } from "@/ui/segmented-control/segmented-control.tsx";
import { GalleryExample, GalleryExamples } from "./gallery.tsx";

const PERIODS = ["1D", "1W", "1M", "3M", "1Y", "5Y"] as const;

type Period = (typeof PERIODS)[number];

const PERIOD_OPTIONS = PERIODS.map((period) => ({ value: period, label: period }));

const VIEW_OPTIONS = [
  { value: "chart", label: "Chart", narrowScreenIcon: ChartLineIcon },
  { value: "list", label: "List", narrowScreenIcon: ListIcon },
] as const;

type View = (typeof VIEW_OPTIONS)[number]["value"];

export function SegmentedControlExamples() {
  const [period, setPeriod] = useState<Period>("1D");
  const [view, setView] = useState<View>("chart");

  return (
    <GalleryExamples layout="grid">
      <GalleryExample>
        <SegmentedControl
          label="Chart period"
          options={PERIOD_OPTIONS}
          value={period}
          onValueChange={setPeriod}
        />
      </GalleryExample>
      <GalleryExample caption="Disabled">
        <SegmentedControl
          label="Chart period, disabled"
          options={PERIOD_OPTIONS}
          value="1W"
          onValueChange={setPeriod}
          disabled
        />
      </GalleryExample>
      <GalleryExample caption="Icons on narrow screens">
        <SegmentedControl
          label="View"
          options={VIEW_OPTIONS}
          value={view}
          onValueChange={setView}
        />
      </GalleryExample>
    </GalleryExamples>
  );
}
