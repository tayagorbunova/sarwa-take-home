import { useState } from "react";
import { Switch } from "@/ui/switch/switch.tsx";
import { GalleryExample, GalleryExamples, GallerySection } from "./gallery-section.tsx";
import styles from "./switch-section.module.css";

type Example = {
  caption: string;
  label: string;
  description: string;
  initiallyChecked: boolean;
};

const EXAMPLES: readonly Example[] = [
  {
    caption: "Off",
    label: "Drop connection",
    description: "Stays down until you turn it off",
    initiallyChecked: false,
  },
  {
    caption: "On",
    label: "Slow network",
    description: "Prices arrive about 8 sec late",
    initiallyChecked: true,
  },
  {
    caption: "Stress: a label and a description longer than the row",
    label: "Drop the connection to the price server and keep it down for as long as you like",
    description:
      "Stays down until you turn it off, even when the browser comes back online or the page is hidden and shown again",
    initiallyChecked: false,
  },
  {
    caption: "Stress: one word too long for the row",
    label: "Supercalifragilisticexpialidociousconnection",
    description: "Unbreakablewordsthatneverendinsideasinglerow",
    initiallyChecked: true,
  },
];

function SwitchExample({ label, description, initiallyChecked }: Omit<Example, "caption">) {
  const [checked, setChecked] = useState(initiallyChecked);

  return (
    <div className={styles.frame}>
      <Switch
        label={label}
        description={description}
        checked={checked}
        onCheckedChange={setChecked}
      />
    </div>
  );
}

export function SwitchSection() {
  return (
    <GallerySection
      title="Switch"
      description="Turns a setting on or off at once, with a label and a line that says what it does. The whole row is the target: click or tap anywhere on it, or tab to it and press Space. Hovering or pressing the row shows the soft fill."
    >
      <GalleryExamples layout="column">
        {EXAMPLES.map((example) => (
          <GalleryExample key={example.caption} caption={example.caption}>
            <SwitchExample
              label={example.label}
              description={example.description}
              initiallyChecked={example.initiallyChecked}
            />
          </GalleryExample>
        ))}
      </GalleryExamples>
    </GallerySection>
  );
}
