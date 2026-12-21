import { Outlet, useParams } from "@tanstack/react-router";
import { ConnectionStatus } from "@/features/connection-status";
import { useLivePrices } from "@/market/live-prices.ts";
import { m } from "@/paraglide/messages.js";
import { ToastRegion } from "@/ui/toast/toast.tsx";

export function LiveLayout() {
  useLivePrices();
  const openSymbol = useParams({ strict: false, select: (params) => params.symbol });

  return (
    <ToastRegion label={m.notifications_label()}>
      <Outlet />
      <ConnectionStatus openSymbol={openSymbol} />
    </ToastRegion>
  );
}
