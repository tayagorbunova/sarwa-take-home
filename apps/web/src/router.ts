import { createRouter, type RouterHistory } from "@tanstack/react-router";
import { deLocalizeUrl, localizeUrl } from "@/paraglide/runtime.js";
import { routeTree } from "./routeTree.gen.ts";
import { isStockTransition, STOCK_TRANSITION } from "./stock-navigation.ts";

const TRANSITION_TYPES = "selector(:active-view-transition-type(any))";

type AppRouterOptions = {
  history?: RouterHistory;
};

export function createAppRouter({ history }: AppRouterOptions = {}) {
  const router = createRouter({
    routeTree,
    history,
    scrollRestoration: true,
    rewrite: {
      input: ({ url }) => deLocalizeUrl(url),
      output: ({ url }) => localizeUrl(url),
    },
    defaultViewTransition: CSS.supports(TRANSITION_TYPES) && {
      types: ({ fromLocation, toLocation }): string[] | false =>
        fromLocation !== undefined &&
        isStockTransition(router, fromLocation.pathname, toLocation.pathname)
          ? [STOCK_TRANSITION]
          : false,
    },
  });

  return router;
}

declare module "@tanstack/react-router" {
  interface Register {
    router: ReturnType<typeof createAppRouter>;
  }
}
