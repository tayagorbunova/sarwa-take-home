import { API_PREFIX, STOCKS_PATH, type StockList } from "@sarwa-take-home/contracts";
import { queryOptions } from "@tanstack/react-query";

const QUARTER_HOUR_MS = 15 * 60 * 1000;

async function fetchStocks(): Promise<StockList> {
  const response = await fetch(`${API_PREFIX}${STOCKS_PATH}`);

  if (!response.ok) {
    throw new Error(`The stock list failed to load with status ${response.status}`);
  }

  return response.json() as Promise<StockList>;
}

function untilNextQuarterHour() {
  return QUARTER_HOUR_MS - (Date.now() % QUARTER_HOUR_MS);
}

export const stockListQuery = queryOptions({
  queryKey: ["stocks"],
  queryFn: fetchStocks,
  refetchInterval: untilNextQuarterHour,
});
