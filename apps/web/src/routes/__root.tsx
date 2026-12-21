import { createRootRoute, Outlet } from "@tanstack/react-router";
import { getTextDirection } from "@/paraglide/runtime.js";
import { DirectionProvider } from "@/ui/direction-provider/direction-provider.ts";
import { TooltipProvider } from "@/ui/tooltip/tooltip.tsx";

function Root() {
  return (
    <DirectionProvider direction={getTextDirection()}>
      <TooltipProvider>
        <Outlet />
      </TooltipProvider>
    </DirectionProvider>
  );
}

export const Route = createRootRoute({ component: Root });
