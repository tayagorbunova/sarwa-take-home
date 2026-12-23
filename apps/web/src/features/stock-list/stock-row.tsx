import type { Quote, Stock, Trend } from "@sarwa-take-home/contracts";
import type { ComponentType, ReactNode, Ref } from "react";
import { ChangeText } from "@/market/change-text/change-text.tsx";
import { FlashingPrice } from "@/market/flashing-price/flashing-price.tsx";
import { useLatestQuote } from "@/market/live-prices.ts";
import { formatChange, toCents } from "@/market/price.ts";
import { StockLogo } from "@/market/stock-logo/stock-logo.tsx";
import { stockTransitionName } from "@/market/stock-transition.ts";
import { useSubscriptionWhileShown } from "@/market/stream-subscriptions.ts";
import { m } from "@/paraglide/messages.js";
import { moveFocus } from "@/shared/move-focus.ts";
import { Sparkline } from "@/ui/sparkline/sparkline.tsx";
import {
  STAR_AFTER_TEXT_CLASS,
  STAR_GROUP_CLASS,
  StarButton,
} from "@/ui/star-button/star-button.tsx";
import styles from "./stock-list.module.css";

export type RowLinkProps = {
  symbol: string;
  className?: string;
  ref?: Ref<HTMLAnchorElement>;
  children: ReactNode;
};

export type RowLink = ComponentType<RowLinkProps>;

type StockRowProps = {
  stock: Stock;
  link: RowLink;
  isReturnedTo: boolean;
  isFrozen: boolean;
  isStarred: boolean;
  onStar: (stock: Stock) => void;
  onUnstar: (stock: Stock) => void;
};

function trendLine(trend: Trend, latest: Quote) {
  if (trend.prices.length === 0) {
    return [];
  }

  const earlier = trend.prices
    .slice(0, -1)
    .map((price, index) => ({ time: trend.start + index * trend.step, value: toCents(price) }));

  return [...earlier, { time: Math.max(trend.end, latest.time), value: toCents(latest.price) }];
}

function focusUnlessFocusIsElsewhere(link: HTMLAnchorElement | null) {
  if (link !== null && document.activeElement === document.body) {
    moveFocus(link);
  }
}

export function StockRow({
  stock,
  link: Link,
  isReturnedTo,
  isFrozen,
  isStarred,
  onStar,
  onUnstar,
}: StockRowProps) {
  const latest = useLatestQuote(stock.quote);
  const rowRef = useSubscriptionWhileShown<HTMLLIElement>(stock.symbol);
  const change = {
    from: toCents(stock.trend.startPrice),
    to: toCents(latest.price),
  };
  const tone = isFrozen ? "flat" : formatChange(change).direction;
  const linkRef = isReturnedTo ? focusUnlessFocusIsElsewhere : undefined;

  return (
    <li ref={rowRef} className={`${styles.row} ${STAR_GROUP_CLASS}`}>
      <div
        className={styles.identity}
        style={{ viewTransitionName: stockTransitionName(stock.symbol) }}
      >
        <StockLogo symbol={stock.symbol} name={stock.name} />
        <div className={styles.names}>
          <div className={styles.nameLine}>
            <Link symbol={stock.symbol} className={styles.link} ref={linkRef}>
              <span lang="en" translate="no" dir="auto">
                {stock.name}
              </span>
            </Link>
            <div className={`${STAR_AFTER_TEXT_CLASS} ${styles.star}`}>
              <StarButton
                label={m.watchlist_watch({ name: stock.name })}
                isStarred={isStarred}
                onStar={() => onStar(stock)}
                onUnstar={() => onUnstar(stock)}
              />
            </div>
          </div>
          <span lang="en" translate="no" className={styles.symbol}>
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
