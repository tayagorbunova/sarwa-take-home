import { API_PREFIX, MARKET_STATUS_PATH, type MarketStatus } from "@sarwa-take-home/contracts";
import { type Query, queryOptions } from "@tanstack/react-query";

async function fetchNewYorkStatus(): Promise<MarketStatus> {
  const response = await fetch(`${API_PREFIX}${MARKET_STATUS_PATH}`);

  if (!response.ok) {
    throw new Error(`New York's market status failed to load with status ${response.status}`);
  }

  return response.json() as Promise<MarketStatus>;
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
