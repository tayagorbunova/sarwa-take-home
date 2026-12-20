import { MoonIcon, SunIcon } from "@phosphor-icons/react";
import { chooseTheme, useThemeChoice } from "@/features/theme";
import styles from "./theme-switch.module.css";
import { type Scheme, useSystemScheme } from "./use-system-scheme.ts";

const ICON_SIZE = "1.25rem";

const OPPOSITE: Record<Scheme, Scheme> = { light: "dark", dark: "light" };

export function ThemeSwitch() {
  const choice = useThemeChoice();
  const system = useSystemScheme();
  const shown = choice === "system" ? system : choice;
  const target = OPPOSITE[shown];
  const Icon = shown === "dark" ? MoonIcon : SunIcon;

  function switchTheme() {
    chooseTheme(target === system ? "system" : target);
  }

  return (
    <button
      type="button"
      aria-label={`Switch to ${target} theme`}
      className={styles.button}
      onClick={switchTheme}
    >
      <Icon aria-hidden="true" size={ICON_SIZE} />
    </button>
  );
}
