import { Radio } from "@base-ui/react/radio";
import { RadioGroup as BaseRadioGroup } from "@base-ui/react/radio-group";
import { CheckIcon } from "@phosphor-icons/react";
import { useId } from "react";
import listItemStyles from "@/ui/list-item/list-item.module.css";
import styles from "./choice-list.module.css";

type Option<Value extends string> = {
  value: Value;
  label: string;
  description?: string;
};

type ChoiceListProps<Value extends string> = {
  label: string;
  options: readonly Option<Value>[];
  value: Value;
  onValueChange: (value: Value) => void;
  disabled?: boolean;
};

type ChoiceProps<Value extends string> = {
  option: Option<Value>;
};

function Choice<Value extends string>({ option }: ChoiceProps<Value>) {
  const labelId = useId();
  const descriptionId = useId();
  const describedBy = option.description === undefined ? undefined : descriptionId;

  return (
    <Radio.Root<Value>
      value={option.value}
      aria-labelledby={labelId}
      aria-describedby={describedBy}
      className={`${listItemStyles.item} ${styles.option}`}
    >
      <span className={listItemStyles.text}>
        <span id={labelId}>{option.label}</span>
        {option.description !== undefined && (
          <span id={descriptionId} className={listItemStyles.description}>
            {option.description}
          </span>
        )}
      </span>
      <Radio.Indicator keepMounted className={styles.check}>
        <CheckIcon aria-hidden="true" className={styles.icon} />
      </Radio.Indicator>
    </Radio.Root>
  );
}

export function ChoiceList<Value extends string>({
  label,
  options,
  value,
  onValueChange,
  disabled = false,
}: ChoiceListProps<Value>) {
  const labelId = useId();

  return (
    <div className={styles.group}>
      <p id={labelId} className={styles.label}>
        {label}
      </p>
      <BaseRadioGroup<Value>
        aria-labelledby={labelId}
        value={value}
        onValueChange={(next) => onValueChange(next)}
        disabled={disabled}
        className={styles.options}
      >
        {options.map((option) => (
          <Choice key={option.value} option={option} />
        ))}
      </BaseRadioGroup>
    </div>
  );
}
