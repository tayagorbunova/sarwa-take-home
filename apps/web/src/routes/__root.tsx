import type { QueryClient } from "@tanstack/react-query";
import { createRootRouteWithContext, Outlet } from "@tanstack/react-router";
import { getTextDirection } from "@/paraglide/runtime.js";
import { DirectionProvider } from "@/ui/direction-provider/direction-provider.ts";

type RouterContext = {
  queryClient: QueryClient;
};

function Root() {
  return (
    <DirectionProvider direction={getTextDirection()}>
      <Outlet />
    </DirectionProvider>
  );
}

export const Route = createRootRouteWithContext<RouterContext>()({ component: Root });
