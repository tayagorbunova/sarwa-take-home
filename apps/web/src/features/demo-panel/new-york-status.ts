import {
  API_PREFIX,
  MARKET_STATUS_PATH,
  type MarketStatus,
  marketStatusSchema,
} from "@sarwa-take-home/contracts";
import { type Query, queryOptions } from "@tanstack/react-query";
import { readReply } from "@/market/api.ts";

async function fetchNewYorkStatus() {
  const response = await fetch(`${API_PREFIX}${MARKET_STATUS_PATH}`);

  return readReply(MARKET_STATUS_PATH, response, marketStatusSchema);
}

function untilStatusChanges(query: Query<MarketStatus>) {
  const status = query.state.data;

  return status === undefined ? false : status.changesAt - status.time;
}

export const newYorkStatusQuery = queryOptions({
  queryKey: ["new-york-status"],
  queryFn: fetchNewYorkStatus,
  refetchInterval: untilStatusChanges,
});
