import { useMediaQuery } from "@/shared/use-media-query.ts";

const WIDE = "(width >= 48rem)";

export function useIsWideFrame() {
  return useMediaQuery(WIDE);
}
