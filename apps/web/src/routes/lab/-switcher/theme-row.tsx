import { type ChangeEvent, useId } from "react";
import { chooseTheme, THEME_CHOICES, useThemeChoice } from "@/features/theme";
import styles from "./lab-chrome.module.css";

export function ThemeRow() {
  const id = useId();
  const choice = useThemeChoice();

  function handleChange(event: ChangeEvent<HTMLSelectElement>) {
    const next = THEME_CHOICES.find((theme) => theme === event.currentTarget.value);

    if (next) {
      chooseTheme(next);
    }
  }

  return (
    <div className={styles.row}>
      <label htmlFor={id}>Theme</label>
      <select id={id} value={choice} className={styles.select} onChange={handleChange}>
        {THEME_CHOICES.map((theme) => (
          <option key={theme} value={theme}>
            {theme}
          </option>
        ))}
      </select>
    </div>
  );
}
