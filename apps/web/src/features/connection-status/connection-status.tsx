import { useConnection } from "@/market/live-prices.ts";
import { ConnectionToast } from "./connection-toast.tsx";

type ConnectionStatusProps = {
  openSymbol: string | undefined;
};

export function ConnectionStatus({ openSymbol }: ConnectionStatusProps) {
  const connection = useConnection(openSymbol);

  return <ConnectionToast connection={connection} />;
}
