import { Outlet, useParams, useSearch } from "@tanstack/react-router";
import { ConnectionStatus } from "@/features/connection-status";
import { usePriceStream } from "@/market/live-prices.ts";
import { m } from "@/paraglide/messages.js";
import { ToastRegion } from "@/ui/toast/toast.tsx";

export function LiveLayout() {
  usePriceStream();
  const openSymbol = useParams({ strict: false, select: (params) => params.symbol });
  const query = useSearch({ strict: false, select: (search) => search.q ?? "" });

  return (
    <ToastRegion label={m.notifications_label()}>
      <Outlet />
      <ConnectionStatus openSymbol={openSymbol} query={query} />
    </ToastRegion>
  );
}
