import { MoonIcon, SunIcon } from "@phosphor-icons/react";
import { m } from "@/paraglide/messages.js";
import { IconButton } from "@/ui/icon-button/icon-button.tsx";
import { chooseTheme, type Scheme } from "./theme-choice.ts";
import { useSystemScheme } from "./use-system-scheme.ts";
import { useThemeChoice } from "./use-theme-choice.ts";

const OPPOSITE: Record<Scheme, Scheme> = { light: "dark", dark: "light" };

export function ThemeSwitch() {
  const choice = useThemeChoice();
  const system = useSystemScheme();
  const shown = choice === "system" ? system : choice;
  const target = OPPOSITE[shown];
  const label = target === "dark" ? m.theme_switch_to_dark() : m.theme_switch_to_light();
  const icon = shown === "dark" ? MoonIcon : SunIcon;

  function switchTheme() {
    chooseTheme(target === system ? "system" : target);
  }

  return <IconButton label={label} icon={icon} onClick={switchTheme} />;
}
