import { m } from "@/paraglide/messages.js";
import { SegmentedControl } from "@/ui/segmented-control/segmented-control.tsx";
import { chooseTheme, THEME_CHOICES, type ThemeChoice } from "./theme-choice.ts";
import { useThemeChoice } from "./use-theme-choice.ts";

const LABELS: Record<ThemeChoice, () => string> = {
  system: m.theme_system,
  light: m.theme_light,
  dark: m.theme_dark,
};

export function ThemePicker() {
  const choice = useThemeChoice();

  return (
    <SegmentedControl
      label={m.theme_label()}
      options={THEME_CHOICES.map((value) => ({ value, label: LABELS[value]() }))}
      value={choice}
      onValueChange={chooseTheme}
    />
  );
}
