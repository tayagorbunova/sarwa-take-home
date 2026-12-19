import { useId, useState } from "react";
import {
  type Control,
  type ControlValue,
  type ControlValues,
  describeValue,
  describeValues,
  type Version,
} from "./controls.ts";
import styles from "./lab-chrome.module.css";
import { ThemeRow } from "./theme-row.tsx";

type ControlsPanelProps = {
  lab: string;
  version: Version;
  values: ControlValues;
  onChange: (key: string, value: ControlValue) => void;
  onReset: () => void;
};

type ControlRowProps = {
  control: Control;
  value: ControlValue;
  onChange: (value: ControlValue) => void;
};

type CopyState =
  { kind: "idle" } | { kind: "copied"; line: string } | { kind: "blocked"; line: string };

function ControlInput({ id, control, value, onChange }: ControlRowProps & { id: string }) {
  if (control.kind === "number") {
    return (
      <input
        id={id}
        type="range"
        min={control.min}
        max={control.max}
        step={control.step}
        value={value}
        className={styles.range}
        onChange={(event) => onChange(event.currentTarget.valueAsNumber)}
      />
    );
  }

  return (
    <select
      id={id}
      value={value}
      className={styles.select}
      onChange={(event) => onChange(event.currentTarget.value)}
    >
      {control.options.map((option) => (
        <option key={option} value={option}>
          {option}
        </option>
      ))}
    </select>
  );
}

function ControlRow({ control, value, onChange }: ControlRowProps) {
  const id = useId();

  return (
    <div className={styles.row}>
      <label htmlFor={id}>{control.label}</label>
      <ControlInput id={id} control={control} value={value} onChange={onChange} />
      {control.kind === "number" && (
        <output htmlFor={id} className={styles.value}>
          {describeValue(control, value)}
        </output>
      )}
    </div>
  );
}

export function ControlsPanel({ lab, version, values, onChange, onReset }: ControlsPanelProps) {
  const [copy, setCopy] = useState<CopyState>({ kind: "idle" });
  const line = describeValues(lab, version, values);
  const copyLabel = copy.kind === "copied" && copy.line === line ? "Copied" : "Copy";

  function copyValues() {
    navigator.clipboard.writeText(line).then(
      () => setCopy({ kind: "copied", line }),
      () => setCopy({ kind: "blocked", line }),
    );
  }

  return (
    <section aria-label={`${version.name} controls`} className={styles.panel}>
      <div className={styles.rows}>
        {Object.entries(version.controls).map(([key, control]) => (
          <ControlRow
            key={key}
            control={control}
            value={values[key] ?? control.default}
            onChange={(value) => onChange(key, value)}
          />
        ))}
        <hr className={styles.separator} />
        <ThemeRow />
      </div>

      {copy.kind === "blocked" && (
        <input
          ref={(input) => input?.select()}
          readOnly
          aria-label="Values to copy"
          value={copy.line}
          className={styles.fallback}
        />
      )}

      <div className={styles.actions}>
        <button type="button" className={styles.button} onClick={onReset}>
          Reset
        </button>
        <button type="button" className={styles.button} onClick={copyValues}>
          {copyLabel}
        </button>
      </div>
    </section>
  );
}
