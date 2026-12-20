const STORAGE_KEY = "theme";

const META_SELECTOR = 'meta[name="color-scheme"]';

const SYSTEM_COLOR_SCHEME = "light dark";

export const THEME_CHOICES = ["system", "light", "dark"] as const;

export type ThemeChoice = (typeof THEME_CHOICES)[number];

export type Scheme = Exclude<ThemeChoice, "system">;

function colorSchemeMeta() {
  const meta = document.querySelector(META_SELECTOR);

  if (!meta) {
    throw new Error(`index.html has no ${META_SELECTOR} element to hold the theme`);
  }

  return meta;
}

export function readThemeChoice(): ThemeChoice {
  const content = colorSchemeMeta().getAttribute("content");

  return content === "light" || content === "dark" ? content : "system";
}

export function chooseTheme(choice: ThemeChoice) {
  colorSchemeMeta().setAttribute("content", choice === "system" ? SYSTEM_COLOR_SCHEME : choice);

  if (choice === "system") {
    localStorage.removeItem(STORAGE_KEY);
  } else {
    localStorage.setItem(STORAGE_KEY, choice);
  }
}

export function subscribeToThemeChoice(onChange: () => void) {
  const observer = new MutationObserver(onChange);

  observer.observe(colorSchemeMeta(), { attributeFilter: ["content"] });

  return () => observer.disconnect();
}
