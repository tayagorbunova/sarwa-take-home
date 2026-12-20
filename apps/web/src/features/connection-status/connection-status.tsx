import { useConnection } from "@/market/live-prices.ts";
import { ConnectionToast } from "./connection-toast.tsx";

export function ConnectionStatus() {
  const connection = useConnection();

  return <ConnectionToast connection={connection} />;
}
