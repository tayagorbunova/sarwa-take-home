import { STREAM_CHANNELS, type StreamChannel } from "@sarwa-take-home/contracts";
import { useEffect, useRef } from "react";
import { createStore } from "zustand/vanilla";

type Counts = ReadonlyMap<string, number>;

type FollowedStocks = Record<StreamChannel, Counts>;

type FollowedChange = {
  channel: StreamChannel;
  added: string[];
  removed: string[];
};

const followedStocks = createStore<FollowedStocks>()(() => ({
  trades: new Map(),
  "day-statistics": new Map(),
}));

const shownRows = new Set<Element>();

const symbolOfRow = new WeakMap<Element, string>();

let rowObserver: IntersectionObserver | undefined;

function changeCounts(channel: StreamChannel, symbols: string[], { by }: { by: 1 | -1 }) {
  if (symbols.length === 0) {
    return;
  }

  followedStocks.setState((state) => {
    const counts = new Map(state[channel]);

    for (const symbol of symbols) {
      const count = (counts.get(symbol) ?? 0) + by;

      if (count > 0) {
        counts.set(symbol, count);
      } else {
        counts.delete(symbol);
      }
    }

    return { [channel]: counts };
  });
}

function follow(channel: StreamChannel, symbols: string[]) {
  changeCounts(channel, symbols, { by: 1 });
}

function unfollow(channel: StreamChannel, symbols: string[]) {
  changeCounts(channel, symbols, { by: -1 });
}

function handleRows(entries: IntersectionObserverEntry[]) {
  const shown: string[] = [];
  const hidden: string[] = [];

  for (const entry of entries) {
    const symbol = symbolOfRow.get(entry.target);

    if (symbol === undefined) {
      continue;
    }

    if (entry.isIntersecting && !shownRows.has(entry.target)) {
      shownRows.add(entry.target);
      shown.push(symbol);
    } else if (!entry.isIntersecting && shownRows.delete(entry.target)) {
      hidden.push(symbol);
    }
  }

  follow("trades", shown);
  unfollow("trades", hidden);
}

function changeIn(channel: StreamChannel, next: Counts, previous: Counts): FollowedChange {
  return {
    channel,
    added: [...next.keys()].filter((symbol) => !previous.has(symbol)),
    removed: [...previous.keys()].filter((symbol) => !next.has(symbol)),
  };
}

export function followedSymbols(channel: StreamChannel) {
  return [...followedStocks.getState()[channel].keys()];
}

export function isFollowed(channel: StreamChannel, symbol: string) {
  return followedStocks.getState()[channel].has(symbol);
}

export function onFollowedChange(listener: (change: FollowedChange) => void) {
  return followedStocks.subscribe((next, previous) => {
    for (const channel of STREAM_CHANNELS) {
      if (next[channel] !== previous[channel]) {
        listener(changeIn(channel, next[channel], previous[channel]));
      }
    }
  });
}

type FollowOptions = {
  channel: StreamChannel;
  enabled?: boolean;
};

export function useFollow(symbol: string, { channel, enabled = true }: FollowOptions) {
  useEffect(() => {
    if (!enabled) {
      return undefined;
    }

    follow(channel, [symbol]);

    return () => unfollow(channel, [symbol]);
  }, [symbol, channel, enabled]);
}

function followWhileShown(row: Element, symbol: string) {
  const observer = (rowObserver ??= new IntersectionObserver(handleRows));

  symbolOfRow.set(row, symbol);
  observer.observe(row);

  return () => {
    observer.unobserve(row);
    symbolOfRow.delete(row);

    if (shownRows.delete(row)) {
      unfollow("trades", [symbol]);
    }
  };
}

export function useFollowWhileShown<Row extends Element>(symbol: string) {
  const rowRef = useRef<Row>(null);

  useEffect(
    () => (rowRef.current === null ? undefined : followWhileShown(rowRef.current, symbol)),
    [symbol],
  );

  return rowRef;
}
