import { useParams } from "@tanstack/react-router";
import type { ComponentType, ReactNode } from "react";
import { MOCK_STOCKS, type MockStock } from "@/routes/lab/-mock/stocks.ts";
import styles from "./app-screen.module.css";
import { ListColumn } from "./list-column.tsx";
import { StockNotFound } from "./stock-not-found.tsx";
import { StockPane } from "./stock-pane.tsx";

type ScreenColumnProps = {
  children: ReactNode;
};

export function ScreenColumn({ children }: ScreenColumnProps) {
  return <div className={styles.screen}>{children}</div>;
}

export function ListScreen() {
  return (
    <ScreenColumn>
      <ListColumn />
    </ScreenColumn>
  );
}

type StockScreenProps = {
  Pane?: ComponentType<{ stock: MockStock }>;
};

export function StockScreen({ Pane = StockPane }: StockScreenProps) {
  const { symbol = "" } = useParams({ strict: false });
  const stock = MOCK_STOCKS.find((candidate) => candidate.symbol === symbol);

  if (!stock) {
    return (
      <ScreenColumn>
        <StockNotFound symbol={symbol} />
      </ScreenColumn>
    );
  }

  return (
    <ScreenColumn>
      <Pane key={stock.symbol} stock={stock} />
    </ScreenColumn>
  );
}
