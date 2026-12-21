import type { HistoryPoint, Quote, Stock } from "@sarwa-take-home/contracts";
import { ChangeText } from "@/market/change-text/change-text.tsx";
import { FlashingPrice } from "@/market/flashing-price/flashing-price.tsx";
import { useLatestQuote } from "@/market/live-prices.ts";
import { formatChange, parsePrice } from "@/market/price.ts";
import { StockLogo } from "@/market/stock-logo/stock-logo.tsx";
import { m } from "@/paraglide/messages.js";
import { Sparkline } from "@/ui/sparkline/sparkline.tsx";
import { STAR_GROUP_CLASS, StarButton } from "@/ui/star-button/star-button.tsx";
import styles from "./stock-list.module.css";

type StockRowProps = {
  stock: Stock;
  isFrozen: boolean;
  isStarred: boolean;
  onStar: (stock: Stock) => void;
  onUnstar: (stock: Stock) => void;
};

function trendLine(trend: HistoryPoint[], latest: Quote) {
  const end = trend.at(-1);

  if (end === undefined) {
    return [];
  }

  const earlier = trend
    .slice(0, -1)
    .map((point) => ({ time: point.time, value: parsePrice(point.price) }));

  return [...earlier, { time: Math.max(end.time, latest.time), value: parsePrice(latest.price) }];
}

export function StockRow({ stock, isFrozen, isStarred, onStar, onUnstar }: StockRowProps) {
  const latest = useLatestQuote(stock.quote);
  const change = {
    from: parsePrice(latest.regularSession.previousClose),
    to: parsePrice(latest.price),
  };
  const tone = isFrozen ? "flat" : formatChange(change).direction;

  return (
    <li className={`${styles.row} ${STAR_GROUP_CLASS}`}>
      <div className={styles.identity}>
        <StockLogo symbol={stock.symbol} name={stock.name} />
        <div className={styles.names}>
          <div className={styles.nameLine}>
            <span translate="no" dir="auto" className={styles.name}>
              {stock.name}
            </span>
            <div className={styles.star}>
              <StarButton
                label={m.watchlist_watch({ name: stock.name })}
                isStarred={isStarred}
                onStar={() => onStar(stock)}
                onUnstar={() => onUnstar(stock)}
              />
            </div>
          </div>
          <span translate="no" className={styles.symbol}>
            {stock.symbol}
          </span>
        </div>
      </div>

      <div className={styles.trend}>
        <Sparkline points={trendLine(stock.trend, latest)} tone={tone} />
      </div>

      <div className={styles.quote}>
        <FlashingPrice price={change.to} isFrozen={isFrozen} />
        <span className={`${styles.change} ${styles.wide}`}>
          <ChangeText change={change} format="amount and percent" isFrozen={isFrozen} />
        </span>
        <span className={`${styles.change} ${styles.narrow}`}>
          <ChangeText change={change} format="percent" isFrozen={isFrozen} />
        </span>
      </div>
    </li>
  );
}
