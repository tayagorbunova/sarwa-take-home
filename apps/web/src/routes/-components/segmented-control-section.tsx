import { useState } from "react";
import { SegmentedControl } from "@/ui/segmented-control/segmented-control.tsx";
import { GallerySection } from "./gallery-section.tsx";
import styles from "./segmented-control-section.module.css";

const PERIODS = ["1D", "1W", "1M", "3M", "1Y", "5Y"] as const;

type Period = (typeof PERIODS)[number];

const PERIOD_OPTIONS = PERIODS.map((period) => ({ value: period, label: period }));

export function SegmentedControlSection() {
  const [period, setPeriod] = useState<Period>("1D");

  return (
    <GallerySection
      title="Segmented control"
      description="Picks one of a few options, such as the theme or a chart period. The selected option slides across. Hover, press or tab to an option to see its other states, and use the arrow keys to move between options."
    >
      <div className={styles.examples}>
        <figure className={styles.example}>
          <SegmentedControl
            label="Chart period"
            options={PERIOD_OPTIONS}
            value={period}
            onValueChange={setPeriod}
          />
          <figcaption className={styles.caption}>Default</figcaption>
        </figure>
        <figure className={styles.example}>
          <SegmentedControl
            label="Chart period, disabled"
            options={PERIOD_OPTIONS}
            value="1W"
            onValueChange={setPeriod}
            disabled
          />
          <figcaption className={styles.caption}>Disabled</figcaption>
        </figure>
      </div>
    </GallerySection>
  );
}
