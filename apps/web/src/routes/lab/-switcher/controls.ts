import type { ReactNode } from "react";

export type NumberControl = {
  kind: "number";
  label: string;
  min: number;
  max: number;
  step: number;
  unit: string;
  default: number;
};

export type ChoiceControl = {
  kind: "choice";
  label: string;
  options: readonly string[];
  default: string;
};

export type Control = NumberControl | ChoiceControl;

export type Controls = Record<string, Control>;

export type ControlValue = number | string;

export type ControlValues = Record<string, ControlValue>;

export type ValuesOf<C extends Controls> = {
  [Key in keyof C]: C[Key] extends ChoiceControl ? C[Key]["options"][number] : number;
};

export type VersionState = {
  id: string;
  name: string;
  render: (values: ControlValues) => ReactNode;
};

export type Version = {
  id: string;
  name: string;
  controls: Controls;
  states: readonly [VersionState, ...VersionState[]];
};

type StateOf<C extends Controls> = {
  id: string;
  name: string;
  render: (values: ValuesOf<C>) => ReactNode;
};

export function defineVersion<C extends Controls>(version: {
  id: string;
  name: string;
  controls: C;
  states: readonly [StateOf<C>, ...StateOf<C>[]];
}): Version {
  function untyped(state: StateOf<C>): VersionState {
    return { ...state, render: (values) => state.render(values as ValuesOf<C>) };
  }

  const [first, ...rest] = version.states;

  return { ...version, states: [untyped(first), ...rest.map(untyped)] };
}

export function isValidValue(control: Control, value: unknown): value is ControlValue {
  if (control.kind === "number") {
    return typeof value === "number" && value >= control.min && value <= control.max;
  }

  return typeof value === "string" && control.options.includes(value);
}

export function describeValue(control: Control, value: ControlValue) {
  return control.kind === "number" ? `${value}${control.unit}` : String(value);
}

export function describeValues(lab: string, version: Version, values: ControlValues) {
  const settings = Object.entries(version.controls).map(([key, control]) => {
    const value = values[key] ?? control.default;

    return `${control.label.toLowerCase()} ${describeValue(control, value)}`;
  });

  return `${lab} / ${version.name}: ${settings.join(", ")}`;
}

export function defaultsOf<C extends Controls>(controls: C) {
  const entries = Object.entries(controls).map(([key, control]) => [key, control.default]);

  return Object.fromEntries(entries) as ValuesOf<C>;
}
