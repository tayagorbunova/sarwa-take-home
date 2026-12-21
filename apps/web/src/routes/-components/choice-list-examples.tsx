import { useState } from "react";
import { ChoiceList } from "@/ui/choice-list/choice-list.tsx";
import { GalleryExample, GalleryExamples } from "./gallery.tsx";
import styles from "./choice-list-examples.module.css";

const HOURS = [
  { value: "follow", label: "Follow New York time", description: "Market closed now" },
  { value: "overnight", label: "Overnight" },
  { value: "pre-market", label: "Pre-market" },
  { value: "regular", label: "Regular" },
  { value: "after-hours", label: "After hours" },
  { value: "closed", label: "Closed" },
] as const;

type Hours = (typeof HOURS)[number]["value"];

export function ChoiceListExamples() {
  const [hours, setHours] = useState<Hours>("follow");

  return (
    <GalleryExamples layout="grid">
      <GalleryExample>
        <div className={styles.frame}>
          <ChoiceList label="Market hours" options={HOURS} value={hours} onValueChange={setHours} />
        </div>
      </GalleryExample>
      <GalleryExample caption="Disabled">
        <div className={styles.frame}>
          <ChoiceList
            label="Market hours"
            options={HOURS}
            value={hours}
            onValueChange={setHours}
            disabled
          />
        </div>
      </GalleryExample>
    </GalleryExamples>
  );
}
