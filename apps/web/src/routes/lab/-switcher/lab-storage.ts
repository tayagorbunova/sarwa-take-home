import { type ControlValue, type ControlValues, isValidValue, type Version } from "./controls.ts";

type Tweak = {
  value: ControlValue;
  default: ControlValue;
};

export type Tweaks = Record<string, Record<string, Tweak>>;

export type LabState = {
  version: string;
  tweaks: Tweaks;
};

const STORAGE_PREFIX = "lab:";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function readTweaks(stored: unknown, versions: readonly Version[]) {
  const tweaks: Tweaks = {};

  if (!isRecord(stored)) {
    return tweaks;
  }

  for (const version of versions) {
    const storedVersion = stored[version.id];

    if (!isRecord(storedVersion)) {
      continue;
    }

    for (const [key, control] of Object.entries(version.controls)) {
      const tweak = storedVersion[key];

      if (
        isRecord(tweak) &&
        tweak.default === control.default &&
        isValidValue(control, tweak.value)
      ) {
        tweaks[version.id] = {
          ...tweaks[version.id],
          [key]: { value: tweak.value, default: control.default },
        };
      }
    }
  }

  return tweaks;
}

function readStored(lab: string): unknown {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_PREFIX + lab) ?? "null");
  } catch {
    return null;
  }
}

export function loadLab(lab: string, versions: readonly [Version, ...Version[]]): LabState {
  const stored = readStored(lab);
  const storedVersion = isRecord(stored) ? stored.version : undefined;
  const version = versions.find((candidate) => candidate.id === storedVersion) ?? versions[0];

  return {
    version: version.id,
    tweaks: readTweaks(isRecord(stored) ? stored.tweaks : undefined, versions),
  };
}

export function saveLab(lab: string, state: LabState) {
  localStorage.setItem(STORAGE_PREFIX + lab, JSON.stringify(state));
}

export function valuesFor(version: Version, tweaks: Tweaks): ControlValues {
  return Object.fromEntries(
    Object.entries(version.controls).map(([key, control]) => {
      const tweak = tweaks[version.id]?.[key];
      const value = tweak?.default === control.default ? tweak.value : control.default;

      return [key, value];
    }),
  );
}
