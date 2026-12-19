import { m } from "@/paraglide/messages.js";
import { SegmentedControl } from "@/ui/segmented-control/segmented-control.tsx";
import { chooseTheme } from "./theme-choice.ts";
import { useThemeChoice } from "./use-theme-choice.ts";

export function ThemeToggle() {
  const choice = useThemeChoice();

  return (
    <SegmentedControl
      label={m.theme_label()}
      options={[
        { value: "system", label: m.theme_system() },
        { value: "light", label: m.theme_light() },
        { value: "dark", label: m.theme_dark() },
      ]}
      value={choice}
      onValueChange={chooseTheme}
    />
  );
}
