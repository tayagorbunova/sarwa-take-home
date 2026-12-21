import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { RouterProvider } from "@tanstack/react-router";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { createAppRouter } from "./router.ts";
import "@/ui/theme/global.css";

const queryClient = new QueryClient();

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
