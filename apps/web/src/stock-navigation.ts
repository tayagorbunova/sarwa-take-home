import type { RegisteredRouter, RouteIds } from "@tanstack/react-router";
import "./stock-navigation.css";

declare module "@tanstack/react-router" {
  interface HistoryState {
    openedFromList?: true;
  }
}

type RouteId = RouteIds<RegisteredRouter["routeTree"]>;

export const OPENED_FROM_LIST = { openedFromList: true } as const;

export const STOCK_TRANSITION = "stock-transition";

const LIST_ROUTE: RouteId = "/_frame/_live/";

const STOCK_ROUTE: RouteId = "/_frame/_live/stocks/$symbol";

function isRoute(router: RegisteredRouter, pathname: string, id: RouteId) {
  const [, , route] = router.getMatchedRoutes(pathname);

  return route?.id === id;
}

export function stockSymbolOf(router: RegisteredRouter, pathname: string) {
  const [, params] = router.getMatchedRoutes(pathname);

  return isRoute(router, pathname, STOCK_ROUTE) ? params.symbol : undefined;
}

export function isStockTransition(router: RegisteredRouter, from: string, to: string) {
  return (
    (isRoute(router, from, LIST_ROUTE) && isRoute(router, to, STOCK_ROUTE)) ||
    (isRoute(router, from, STOCK_ROUTE) && isRoute(router, to, LIST_ROUTE))
  );
}
