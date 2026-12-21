import { getRouteApi, Link, useRouter } from "@tanstack/react-router";
import { useState } from "react";
import { MarketStatus } from "@/features/market-status";
import { type ListView, LiveStockList, type RowLinkProps } from "@/features/stock-list";
import { OPENED_FROM_LIST, stockSymbolOf } from "@/stock-navigation.ts";
import styles from "./app-page.module.css";

const route = getRouteApi("/_frame/_live/");

function StockLink({ symbol, ...props }: RowLinkProps) {
  return <Link {...props} to="/stocks/$symbol" params={{ symbol }} state={OPENED_FROM_LIST} />;
}

function useReturnedFrom() {
  const router = useRouter();
  const [returnedFrom] = useState(() => {
    const previous = router.state.resolvedLocation;

    return previous === undefined ? undefined : stockSymbolOf(router, previous.pathname);
  });

  return returnedFrom;
}

export function AppPage() {
  const search = route.useSearch();
  const navigate = route.useNavigate();
  const returnedFrom = useReturnedFrom();

  function showView(list: ListView) {
    void navigate({ search: (previous) => ({ ...previous, list }), viewTransition: false });
  }

  function searchFor(q: string) {
    void navigate({
      search: (previous) => ({ ...previous, q }),
      replace: true,
      resetScroll: false,
      viewTransition: false,
    });
  }

  return (
    <div className={styles.page}>
      <MarketStatus />
      <LiveStockList
        view={search.list}
        onViewChange={showView}
        query={search.q}
        onQueryChange={searchFor}
        rowLink={StockLink}
        returnedFrom={returnedFrom}
      />
    </div>
  );
}
