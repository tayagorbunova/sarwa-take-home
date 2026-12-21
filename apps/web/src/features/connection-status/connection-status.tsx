import { type PageShown, useConnection } from "@/market/live-prices.ts";
import { ConnectionToast } from "./connection-toast.tsx";

export function ConnectionStatus(page: PageShown) {
  const connection = useConnection(page);

  return <ConnectionToast connection={connection} />;
}
