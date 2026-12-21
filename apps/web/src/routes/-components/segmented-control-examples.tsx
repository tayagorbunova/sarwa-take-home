import { useState } from "react";
import { SegmentedControl } from "@/ui/segmented-control/segmented-control.tsx";
import { GalleryExample, GalleryExamples } from "./gallery.tsx";

const PERIODS = ["1D", "1W", "1M", "3M", "1Y", "5Y"] as const;

type Period = (typeof PERIODS)[number];

const PERIOD_OPTIONS = PERIODS.map((period) => ({ value: period, label: period }));

export function SegmentedControlExamples() {
  const [period, setPeriod] = useState<Period>("1D");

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
    </GalleryExamples>
  );
}
