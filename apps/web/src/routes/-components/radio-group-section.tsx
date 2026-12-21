import { type ComponentProps, useState } from "react";
import { RadioGroup } from "@/ui/radio-group/radio-group.tsx";
import { GalleryExample, GalleryExamples, GallerySection } from "./gallery-section.tsx";
import styles from "./radio-group-section.module.css";

type Example = Pick<ComponentProps<typeof RadioGroup<string>>, "label" | "options"> & {
  caption: string;
  initialValue: string;
};

const EXAMPLES: readonly Example[] = [
  {
    caption: "Six options, one with a description",
    label: "Market hours",
    initialValue: "follow",
    options: [
      { value: "follow", label: "Follow New York time", description: "Market closed now" },
      { value: "overnight", label: "Overnight" },
      { value: "pre-market", label: "Pre-market" },
      { value: "regular", label: "Regular" },
      { value: "after-hours", label: "After hours" },
      { value: "closed", label: "Closed" },
    ],
  },
  {
    caption: "Stress: a label, options and a description longer than the row",
    label: "Which hours of the trading day the prices on every page should show",
    initialValue: "follow",
    options: [
      {
        value: "follow",
        label: "Follow the real time in New York, whatever this device’s own clock says",
        description:
          "The market is closed now, so prices barely move until the overnight session opens",
      },
      { value: "unbreakable", label: "Supercalifragilisticexpialidocioussession" },
      { value: "short", label: "Closed" },
    ],
  },
];

function RadioGroupExample({ label, options, initialValue }: Omit<Example, "caption">) {
  const [value, setValue] = useState(initialValue);

  return (
    <div className={styles.frame}>
      <RadioGroup label={label} options={options} value={value} onValueChange={setValue} />
    </div>
  );
}

export function RadioGroupSection() {
  return (
    <GallerySection
      title="Radio group"
      description="Picks one option from a short list, which takes effect at once. A check mark shows the chosen one, and an option may have a line under it. Click or tap a row, or tab into the group and move with the arrow keys. Hovering or pressing a row shows the soft fill."
    >
      <GalleryExamples layout="column">
        {EXAMPLES.map((example) => (
          <GalleryExample key={example.caption} caption={example.caption}>
            <RadioGroupExample
              label={example.label}
              options={example.options}
              initialValue={example.initialValue}
            />
          </GalleryExample>
        ))}
      </GalleryExamples>
    </GallerySection>
  );
}
