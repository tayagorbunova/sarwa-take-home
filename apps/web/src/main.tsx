import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { RouterProvider } from "@tanstack/react-router";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { shouldRetry } from "@/market/api.ts";
import { m } from "@/paraglide/messages.js";
import { getLocale, getTextDirection } from "@/paraglide/runtime.js";
import { createAppRouter } from "./router.ts";
import "@/ui/theme/global.css";

document.documentElement.lang = getLocale();
document.documentElement.dir = getTextDirection();
document.title = m.app_title();

const queryClient = new QueryClient({ defaultOptions: { queries: { retry: shouldRetry } } });

const router = createAppRouter({ queryClient });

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
