import { useMediaQuery } from "@/shared/use-media-query.ts";
import type { Scheme } from "./theme-choice.ts";

const DARK_QUERY = "(prefers-color-scheme: dark)";

export function useSystemScheme(): Scheme {
  return useMediaQuery(DARK_QUERY) ? "dark" : "light";
}
