import { Radio } from "@base-ui/react/radio";
import { RadioGroup } from "@base-ui/react/radio-group";
import type { ComponentProps, ComponentType } from "react";
import styles from "./segmented-control.module.css";

type Option<Value extends string> = {
  value: Value;
  label: string;
  narrowScreenIcon?: ComponentType<ComponentProps<"svg">>;
};

type SegmentedControlProps<Value extends string> = {
  label: string;
  options: readonly Option<Value>[];
  value: Value;
  onValueChange: (value: Value) => void;
  disabled?: boolean;
  narrowScreenPadding?: "regular" | "small";
};

export function SegmentedControl<Value extends string>({
  label,
  options,
  value,
  onValueChange,
  disabled,
  narrowScreenPadding = "regular",
}: SegmentedControlProps<Value>) {
  return (
    <RadioGroup<Value>
      aria-label={label}
      data-narrow-screen-padding={narrowScreenPadding}
      className={styles.root}
      value={value}
      onValueChange={onValueChange}
      disabled={disabled}
    >
      {options.map((option) => (
        <Radio.Root<Value>
          key={option.value}
          value={option.value}
          aria-label={option.narrowScreenIcon && option.label}
          data-has-icon={option.narrowScreenIcon !== undefined}
          className={styles.option}
        >
          {option.narrowScreenIcon && (
            <option.narrowScreenIcon aria-hidden="true" className={styles.icon} />
          )}
          <span className={styles.label}>{option.label}</span>
        </Radio.Root>
      ))}
    </RadioGroup>
  );
}
