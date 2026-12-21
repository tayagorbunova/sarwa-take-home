import { getRouteApi } from "@tanstack/react-router";
import { ConnectionStatus } from "@/features/connection-status";
import { MarketStatus } from "@/features/market-status";
import { type ListView, LiveStockList } from "@/features/stock-list";
import { useLivePrices } from "@/market/live-prices.ts";
import { useWatchlistSync } from "@/market/watchlist/watchlist.ts";
import { m } from "@/paraglide/messages.js";
import { ToastRegion } from "@/ui/toast/toast.tsx";
import styles from "./app-page.module.css";

const route = getRouteApi("/_frame/");

function searchFor(view: ListView) {
  return view === "all" ? {} : { list: view };
}

export function AppPage() {
  useLivePrices();
  useWatchlistSync();
  const search = route.useSearch();
  const navigate = route.useNavigate();

  return (
    <ToastRegion label={m.notifications_label()}>
      <div className={styles.page}>
        <MarketStatus />
        <LiveStockList
          view={search.list ?? "all"}
          onViewChange={(view) => void navigate({ search: searchFor(view) })}
        />
      </div>
      <ConnectionStatus />
    </ToastRegion>
  );
}
