import { useChartChoice } from "@/routes/lab/-candles/candle-choice.ts";
import { isDown, showsFrozen } from "@/routes/lab/-connection/connection-look.ts";
import { useConnection } from "@/routes/lab/-connection/connection-store.ts";
import { ScreenColumn, StockScreen } from "@/routes/lab/-layout/app-screen.tsx";
import { ListColumn } from "@/routes/lab/-layout/list-column.tsx";
import { StockPane } from "@/routes/lab/-layout/stock-pane.tsx";
import type { MockStock } from "@/routes/lab/-mock/stocks.ts";
import { stockClock, useDemo } from "./demo-store.ts";

export function DemoListScreen() {
  const demo = useDemo();
  const connection = useConnection();
  const missingStatus = isDown(connection) ? "unavailable" : "loading";

  return (
    <ScreenColumn>
      <ListColumn
        isLoading={!connection.isLoaded}
        frozen={showsFrozen(connection, true)}
        missingStatus={connection.isLoaded ? undefined : missingStatus}
        clockStart={demo.clockStart}
      />
    </ScreenColumn>
  );
}

type DemoPaneProps = {
  stock: MockStock;
};

function DemoPane({ stock }: DemoPaneProps) {
  const chart = useChartChoice();
  const demo = useDemo();
  const connection = useConnection();

  return (
    <StockPane
      stock={stock}
      chart={chart}
      isLoading={!connection.isLoaded}
      frozen={showsFrozen(connection, true)}
      clock={stockClock(demo.hours)}
    />
  );
}

export function DemoStockScreen() {
  return <StockScreen Pane={DemoPane} />;
}
