import { getRouteApi } from "@tanstack/react-router";
import { MarketStatus } from "@/features/market-status";
import { type ListView, LiveStockList } from "@/features/stock-list";
import styles from "./app-page.module.css";

const route = getRouteApi("/_frame/_live/");

function searchFor(view: ListView) {
  return view === "all" ? {} : { list: view };
}

export function AppPage() {
  const search = route.useSearch();
  const navigate = route.useNavigate();

  return (
    <div className={styles.page}>
      <MarketStatus />
      <LiveStockList
        view={search.list ?? "all"}
        onViewChange={(view) => void navigate({ search: searchFor(view) })}
      />
    </div>
  );
}
