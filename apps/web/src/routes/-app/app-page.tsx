import { MarketStatus } from "@/features/market-status";
import { LiveStockList } from "@/features/stock-list";
import { useLivePrices } from "@/market/live-prices.ts";
import styles from "./app-page.module.css";

export function AppPage() {
  useLivePrices();

  return (
    <div className={styles.page}>
      <MarketStatus />
      <LiveStockList />
    </div>
  );
}
