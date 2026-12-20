import { useMarketStatus } from "@/market/live-prices.ts";
import { Clocks } from "./clocks.tsx";
import { useCurrentMinute } from "./use-current-minute.ts";

export function MarketStatus() {
  const status = useMarketStatus();
  const minute = useCurrentMinute();

  return <Clocks status={status} now={minute} />;
}
