import { useIsDisconnected, useMarketStatus } from "@/market/live-prices.ts";
import { Clocks } from "./clocks.tsx";
import { useCurrentMinute } from "@/market/use-current-minute.ts";

export function MarketStatus() {
  const status = useMarketStatus();
  const minute = useCurrentMinute();
  const missing = useIsDisconnected() ? "unavailable" : "loading";

  return <Clocks status={status} now={minute} missing={missing} />;
}
