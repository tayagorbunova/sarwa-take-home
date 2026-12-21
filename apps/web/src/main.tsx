import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { createRouter, RouterProvider } from "@tanstack/react-router";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { routeTree } from "./routeTree.gen.ts";
import "@/ui/theme/global.css";

const STOCK_PAGE = /\/stocks\/[^/]+$/;

function listOf(stockPath: string) {
  return stockPath.replace(STOCK_PAGE, "") || "/";
}

function isStockMove(from: string, to: string) {
  return (
    (STOCK_PAGE.test(from) && listOf(from) === to) || (STOCK_PAGE.test(to) && listOf(to) === from)
  );
}

const queryClient = new QueryClient();

const router = createRouter({
  routeTree,
  context: { queryClient },
  scrollRestoration: true,
  defaultViewTransition: {
    types: ({ fromLocation, toLocation }) =>
      fromLocation !== undefined && isStockMove(fromLocation.pathname, toLocation.pathname)
        ? ["stock-move"]
        : false,
  },
});

declare module "@tanstack/react-router" {
  interface Register {
    router: typeof router;
  }
}

const container = document.getElementById("root");

if (!container) {
  throw new Error("index.html has no #root element to render the app into");
}

createRoot(container).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>
  </StrictMode>,
);
