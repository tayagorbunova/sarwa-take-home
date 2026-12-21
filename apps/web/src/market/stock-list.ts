import { API_PREFIX, STOCKS_PATH, type StockList } from "@sarwa-take-home/contracts";
import { queryOptions, useQuery } from "@tanstack/react-query";
import { type DemoSettings, useDemoSettings } from "./demo-settings.ts";
import { recordServerTime, serverNow } from "./server-clock.ts";

const QUARTER_HOUR_MS = 15 * 60 * 1000;

export const STOCK_LIST_KEY = ["stocks"];

type ListSettings = Pick<DemoSettings, "choice" | "clockOffset" | "slowNetwork">;

async function fetchStocks(settings: ListSettings): Promise<StockList> {
  const query = new URLSearchParams({
    clockOffset: String(settings.clockOffset),
    slowNetwork: String(settings.slowNetwork),
  });
  const sentAt = performance.now();
  const response = await fetch(`${API_PREFIX}${STOCKS_PATH}?${query}`);
  const roundTrip = performance.now() - sentAt;
  const receivedAt = Date.now();

  if (!response.ok) {
    throw new Error(`The stock list failed to load with status ${response.status}`);
  }

  const list = (await response.json()) as StockList;

  recordServerTime({ serverTime: list.time - settings.clockOffset, roundTrip, receivedAt });

  return list;
}

function untilNextQuarterHour() {
  return QUARTER_HOUR_MS - (serverNow() % QUARTER_HOUR_MS);
}

function stockListQuery(settings: ListSettings) {
  return queryOptions({
    queryKey: [...STOCK_LIST_KEY, settings.choice],
    queryFn: () => fetchStocks(settings),
    refetchInterval: untilNextQuarterHour,
  });
}

function useListSettings(): ListSettings {
  const choice = useDemoSettings((settings) => settings.choice);
  const clockOffset = useDemoSettings((settings) => settings.clockOffset);
  const slowNetwork = useDemoSettings((settings) => settings.slowNetwork);

  return { choice, clockOffset, slowNetwork };
}

export function useStockList<Selected>(select: (list: StockList) => Selected) {
  return useQuery({ ...stockListQuery(useListSettings()), select });
}

export function useHasStockList() {
  const loaded = useQuery({
    ...stockListQuery(useListSettings()),
    enabled: false,
    select: () => true,
  });

  return loaded.data === true;
}
