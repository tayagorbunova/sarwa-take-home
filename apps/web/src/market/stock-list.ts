import { STOCKS_PATH, type StockList } from "@sarwa-take-home/contracts";
import { queryOptions, useQuery } from "@tanstack/react-query";
import { demoRequest, useDemoChoice } from "./demo/demo-options.ts";
import { recordServerTime, serverNow } from "./server-clock.ts";

const QUARTER_HOUR_MS = 15 * 60 * 1000;

export const STOCK_LIST_KEY = ["stocks"];

async function fetchStocks(): Promise<StockList> {
  const request = demoRequest(STOCKS_PATH);
  const sentAt = performance.now();
  const response = await fetch(request.address);
  const roundTrip = performance.now() - sentAt;
  const receivedAt = Date.now();

  if (!response.ok) {
    throw new Error(`The stock list failed to load with status ${response.status}`);
  }

  const list = (await response.json()) as StockList;

  recordServerTime({ serverTime: list.time - request.clockOffset, roundTrip, receivedAt });

  return list;
}

function untilNextQuarterHour() {
  return QUARTER_HOUR_MS - (serverNow() % QUARTER_HOUR_MS);
}

function stockListQuery(choice: number) {
  return queryOptions({
    queryKey: [...STOCK_LIST_KEY, choice],
    queryFn: fetchStocks,
    refetchInterval: untilNextQuarterHour,
  });
}

export function useStockList<Selected>(select: (list: StockList) => Selected) {
  return useQuery({ ...stockListQuery(useDemoChoice()), select });
}

export function useHasStockList() {
  const loaded = useQuery({
    ...stockListQuery(useDemoChoice()),
    enabled: false,
    select: () => true,
  });

  return loaded.data === true;
}
