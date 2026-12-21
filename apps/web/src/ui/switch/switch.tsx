import { Switch as BaseSwitch } from "@base-ui/react/switch";
import { useId } from "react";
import listItemStyles from "@/ui/list-item/list-item.module.css";
import styles from "./switch.module.css";

type SwitchProps = {
  label: string;
  description: string;
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
  disabled?: boolean;
};

export function Switch({
  label,
  description,
  checked,
  onCheckedChange,
  disabled = false,
}: SwitchProps) {
  const labelId = useId();
  const descriptionId = useId();

  return (
    <label className={`${listItemStyles.item} ${styles.row}`}>
      <span className={listItemStyles.text}>
        <span id={labelId}>{label}</span>
        <span id={descriptionId} className={listItemStyles.description}>
          {description}
        </span>
      </span>
      <BaseSwitch.Root
        checked={checked}
        disabled={disabled}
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
