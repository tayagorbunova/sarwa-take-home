import { useState } from "react";
import { Switch } from "@/ui/switch/switch.tsx";
import { GalleryExample, GalleryExamples } from "./gallery.tsx";
import styles from "./switch-examples.module.css";

type SwitchExampleProps = {
  label: string;
  description: string;
  initiallyChecked: boolean;
  disabled?: boolean;
};

function SwitchExample({
  label,
  description,
  initiallyChecked,
  disabled = false,
}: SwitchExampleProps) {
  const [checked, setChecked] = useState(initiallyChecked);

  return (
    <div className={styles.frame}>
      <Switch
        label={label}
        description={description}
        checked={checked}
        onCheckedChange={setChecked}
        disabled={disabled}
      />
    </div>
  );
}

export function SwitchExamples() {
  return (
    <GalleryExamples layout="grid">
      <GalleryExample caption="Off">
        <SwitchExample
          label="Drop connection"
          description="Stays down until you turn it off"
          initiallyChecked={false}
        />
      </GalleryExample>
      <GalleryExample caption="On">
        <SwitchExample
          label="Slow network"
          description="Prices arrive about 8 sec late"
          initiallyChecked={true}
        />
      </GalleryExample>
      <GalleryExample caption="Disabled">
        <SwitchExample
          label="Drop connection"
          description="Stays down until you turn it off"
          initiallyChecked={false}
          disabled
        />
      </GalleryExample>
    </GalleryExamples>
  );
}
