import { ConnectionStatus } from "@/features/connection-status";
import { MarketStatus } from "@/features/market-status";
import { LiveStockList } from "@/features/stock-list";
import { useLivePrices } from "@/market/live-prices.ts";
import { useWatchlistSync } from "@/market/watchlist/watchlist.ts";
import { m } from "@/paraglide/messages.js";
import { ToastRegion } from "@/ui/toast/toast.tsx";
import styles from "./app-page.module.css";

export function AppPage() {
  useLivePrices();
  useWatchlistSync();

  return (
    <ToastRegion label={m.notifications_label()}>
      <div className={styles.page}>
        <MarketStatus />
        <LiveStockList />
      </div>
      <ConnectionStatus />
    </ToastRegion>
  );
}
