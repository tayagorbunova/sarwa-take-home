import { Outlet } from "@tanstack/react-router";
import { ConnectionStatus } from "@/features/connection-status";
import { useLivePrices } from "@/market/live-prices.ts";
import { useWatchlistSync } from "@/market/watchlist/watchlist.ts";
import { m } from "@/paraglide/messages.js";
import { ToastRegion } from "@/ui/toast/toast.tsx";

export function LiveLayout() {
  useLivePrices();
  useWatchlistSync();

  return (
    <ToastRegion label={m.notifications_label()}>
      <Outlet />
      <ConnectionStatus />
    </ToastRegion>
  );
}
