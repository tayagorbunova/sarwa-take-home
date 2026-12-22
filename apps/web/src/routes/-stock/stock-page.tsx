import type { Period } from "@sarwa-take-home/contracts";
import { createLink, getRouteApi, useLocation, useRouter } from "@tanstack/react-router";
import type { MouseEvent, RefCallback } from "react";
import { LiveKeyStatistics } from "@/features/key-statistics";
import { type ChartKind, LiveStockChart } from "@/features/stock-chart";
import { NotFoundError } from "@/market/api.ts";
import { useStock } from "@/market/stocks.ts";
import { LogoPlaceholder, StockLogo } from "@/market/stock-logo/stock-logo.tsx";
import { stockTransitionName } from "@/market/stock-transition.ts";
import { useSubscription } from "@/market/stream-subscriptions.ts";
import { useStarActions, type WatchlistStock } from "@/market/watchlist/star-actions.tsx";
import { useWatchlist } from "@/market/watchlist/watchlist.ts";
import { m } from "@/paraglide/messages.js";
import { isolate } from "@/shared/bidi-isolate.ts";
import { useAnnouncement } from "@/shared/use-announcement.ts";
import { useHeadingFocus } from "@/shared/use-heading-focus.ts";
import { BackLink } from "@/ui/back-link/back-link.tsx";
import { Button } from "@/ui/button/button.tsx";
import { Skeleton } from "@/ui/skeleton/skeleton.tsx";
import { STAR_AFTER_TEXT_CLASS, StarButton } from "@/ui/star-button/star-button.tsx";
import { VisuallyHidden } from "@/ui/visually-hidden/visually-hidden.tsx";
import styles from "./stock-page.module.css";

type StockStatus =
  { kind: "loading" } | { kind: "failed" } | { kind: "missing" } | { kind: "found"; name: string };

type HeadingProps = {
  headingRef: RefCallback<HTMLHeadingElement>;
};

type NameBlockProps = HeadingProps & {
  symbol: string;
  status: Extract<StockStatus, { kind: "loading" | "found" }>;
};

type ContentProps = HeadingProps & {
  symbol: string;
  status: StockStatus;
  onRetry: () => void;
  onFailureFocus: () => void;
};

const route = getRouteApi("/_frame/_live/stocks/$symbol");

const StocksLink = createLink(BackLink);

function useStockStatus(symbol: string) {
  const loaded = useStock(symbol);

  function statusOf(): StockStatus {
    if (loaded.status === "pending") {
      return { kind: "loading" };
    }

    if (loaded.error instanceof NotFoundError) {
      return { kind: "missing" };
    }

    if (loaded.isLoadingError) {
      return { kind: "failed" };
    }

    return { kind: "found", name: loaded.data.name };
  }

  return { status: statusOf(), retry: () => void loaded.refetch() };
}

function Star({ symbol, name }: WatchlistStock) {
  const watchlist = useWatchlist();
  const stars = useStarActions();

  return (
    <div className={STAR_AFTER_TEXT_CLASS}>
      <StarButton
        label={m.watchlist_watch({ name })}
        isStarred={watchlist.has(symbol)}
        onStar={() => stars.star({ symbol, name })}
        onUnstar={() => stars.unstar({ symbol, name })}
      />
    </div>
  );
}

function NameBlock({ symbol, status, headingRef }: NameBlockProps) {
  if (status.kind === "loading") {
    return (
      <div className={styles.identity}>
        <LogoPlaceholder />
        <div className={styles.names}>
          <span className={styles.name}>
            <Skeleton width="8rem" />
          </span>
          <span lang="en" translate="no" className={styles.symbol}>
            {symbol}
          </span>
        </div>
      </div>
    );
  }

  return (
    <div className={styles.identity} style={{ viewTransitionName: stockTransitionName(symbol) }}>
      <StockLogo symbol={symbol} name={status.name} />
      <div className={styles.names}>
        <div className={styles.nameLine}>
          <h1
            ref={headingRef}
            tabIndex={-1}
            dir="auto"
            lang="en"
            translate="no"
            className={styles.name}
          >
            {status.name}
          </h1>
          <Star symbol={symbol} name={status.name} />
        </div>
        <span lang="en" translate="no" className={styles.symbol}>
          {symbol}
        </span>
      </div>
    </div>
  );
}

function StockDetails({ symbol, status, headingRef }: NameBlockProps) {
  const search = route.useSearch();
  const navigate = route.useNavigate();

  function showPeriod(period: Period) {
    void navigate({
      search: (previous) => ({ ...previous, period }),
      state: true,
      replace: true,
      resetScroll: false,
    });
  }

  function showChart(chart: ChartKind) {
    void navigate({
      search: (previous) => ({ ...previous, chart }),
      state: true,
      replace: true,
      resetScroll: false,
    });
  }

  return (
    <div className={styles.sections}>
      <div className={styles.top}>
        <NameBlock symbol={symbol} status={status} headingRef={headingRef} />
        <LiveStockChart
          symbol={symbol}
          period={search.period}
          onPeriodChange={showPeriod}
          kind={search.chart}
          onKindChange={showChart}
        />
      </div>
      <LiveKeyStatistics symbol={symbol} />
    </div>
  );
}

function Content({ symbol, status, headingRef, onRetry, onFailureFocus }: ContentProps) {
  if (status.kind === "failed") {
    return (
      <div className={styles.message} onFocus={onFailureFocus}>
        <p className={styles.detail}>{m.stock_failed()}</p>
        <Button onClick={onRetry}>{m.try_again()}</Button>
      </div>
    );
  }

  if (status.kind === "missing") {
    return (
      <div className={styles.message}>
        <h1 ref={headingRef} tabIndex={-1} className={styles.title}>
          {m.stock_not_found()}
        </h1>
        <p className={styles.detail}>{m.stock_not_found_detail({ symbol: isolate(symbol) })}</p>
      </div>
    );
  }

  return <StockDetails symbol={symbol} status={status} headingRef={headingRef} />;
}

function isPlainClick(event: MouseEvent) {
  return event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey;
}

function StocksBackLink() {
  const router = useRouter();
  const isOpenedFromList = useLocation({ select: (location) => location.state.openedFromList });

  function goBackToList(event: MouseEvent) {
    if (isOpenedFromList !== true || !isPlainClick(event)) {
      return;
    }

    event.preventDefault();
    router.history.back();
  }

  return (
    <StocksLink to="/" onClick={goBackToList}>
      {m.stocks_title()}
    </StocksLink>
  );
}

export function StockPage() {
  const { symbol } = route.useParams();
  const { status, retry } = useStockStatus(symbol);
  const isFound = status.kind === "found";
  useSubscription(symbol, { channel: "trades", enabled: isFound });
  useSubscription(symbol, { channel: "day-statistics", enabled: isFound });
  const { headingRef, focusNextHeading } = useHeadingFocus();
  const announcement = useAnnouncement(status.kind === "failed" ? m.stock_failed() : "");

  return (
    <article className={styles.page}>
      <div className={styles.back}>
        <StocksBackLink />
      </div>
      <VisuallyHidden>
        <span role="status">{announcement}</span>
      </VisuallyHidden>
      <Content
        symbol={symbol}
        status={status}
        headingRef={headingRef}
        onRetry={retry}
        onFailureFocus={focusNextHeading}
      />
    </article>
  );
}
