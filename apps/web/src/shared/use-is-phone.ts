import { useMediaQuery } from "./use-media-query.ts";

const PHONE_QUERY = "(width < 48rem)";

export function useIsPhone() {
  return useMediaQuery(PHONE_QUERY);
}
