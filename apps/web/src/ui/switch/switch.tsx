import { Switch as BaseSwitch } from "@base-ui/react/switch";
import { useId } from "react";
import styles from "./switch.module.css";

type SwitchProps = {
  label: string;
  description: string;
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
};

export function Switch({ label, description, checked, onCheckedChange }: SwitchProps) {
  const labelId = useId();
  const descriptionId = useId();

  return (
    <label className={styles.row}>
      <span className={styles.text}>
        <span id={labelId}>{label}</span>
        <span id={descriptionId} className={styles.description}>
          {description}
        </span>
      </span>
      <BaseSwitch.Root
        checked={checked}
        onCheckedChange={(next) => onCheckedChange(next)}
        aria-labelledby={labelId}
        aria-describedby={descriptionId}
        className={styles.track}
      >
        <BaseSwitch.Thumb className={styles.thumb} />
      </BaseSwitch.Root>
    </label>
  );
}
