import type { QueryClient } from "@tanstack/react-query";
import { createRootRouteWithContext, Outlet } from "@tanstack/react-router";
import { getTextDirection } from "@/paraglide/runtime.js";
import { DirectionProvider } from "@/ui/direction-provider/direction-provider.ts";
import { TooltipProvider } from "@/ui/tooltip/tooltip.tsx";

type RouterContext = {
  queryClient: QueryClient;
};

function Root() {
  return (
    <DirectionProvider direction={getTextDirection()}>
      <TooltipProvider>
        <Outlet />
      </TooltipProvider>
    </DirectionProvider>
  );
}

export const Route = createRootRouteWithContext<RouterContext>()({ component: Root });
