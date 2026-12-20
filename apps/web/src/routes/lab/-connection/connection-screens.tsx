import { useChartChoice } from "@/routes/lab/-candles/candle-choice.ts";
import { ScreenColumn, StockScreen } from "@/routes/lab/-layout/app-screen.tsx";
import { ListColumn } from "@/routes/lab/-layout/list-column.tsx";
import { StockPane } from "@/routes/lab/-layout/stock-pane.tsx";
import type { MockStock } from "@/routes/lab/-mock/stocks.ts";
import { isDown, showsFrozen, useGreysFrozenPrices } from "./connection-look.ts";
import { useConnection } from "./connection-store.ts";

export function ConnectionListScreen() {
  const connection = useConnection();
  const greysFrozenPrices = useGreysFrozenPrices();
  const missingStatus = isDown(connection) ? "unavailable" : "loading";

  return (
    <ScreenColumn>
      <ListColumn
        isLoading={!connection.isLoaded}
        frozen={showsFrozen(connection, greysFrozenPrices)}
        missingStatus={connection.isLoaded ? undefined : missingStatus}
      />
    </ScreenColumn>
  );
}

type ConnectionPaneProps = {
  stock: MockStock;
};

function ConnectionPane({ stock }: ConnectionPaneProps) {
  const chart = useChartChoice();
  const connection = useConnection();
  const greysFrozenPrices = useGreysFrozenPrices();

  return (
    <StockPane
      stock={stock}
      chart={chart}
      isLoading={!connection.isLoaded}
      frozen={showsFrozen(connection, greysFrozenPrices)}
    />
  );
}

export function ConnectionStockScreen() {
  return <StockScreen Pane={ConnectionPane} />;
}
