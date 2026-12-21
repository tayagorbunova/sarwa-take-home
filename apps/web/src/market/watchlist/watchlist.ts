import type { Stock } from "@sarwa-take-home/contracts";
import { queryOptions, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";
import {
  addToWatchlist,
  fetchWatchlist,
  removeFromWatchlist,
  subscribeToOtherTabs,
} from "./watchlist-storage.ts";

type Symbols = ReadonlySet<string>;

type Change = (symbols: Symbols, symbol: string) => Symbols;

export type WatchedStock = Pick<Stock, "symbol" | "name">;

type SaveFailure = {
  onFailedSave: (stock: WatchedStock) => void;
};

type WatchlistChange = SaveFailure & {
  save: (symbol: string) => Promise<void>;
  change: Change;
  undo: Change;
};

const WATCHLIST_KEY = ["watchlist"];

export const watchlistQuery = queryOptions({
  queryKey: WATCHLIST_KEY,
  queryFn: fetchWatchlist,
  staleTime: Infinity,
  networkMode: "always",
});

function withSymbol(symbols: Symbols, symbol: string) {
  return new Set(symbols).add(symbol);
}

function withoutSymbol(symbols: Symbols, symbol: string) {
  const next = new Set(symbols);

  next.delete(symbol);

  return next;
}

function useWatchlistChange({ save, change, undo, onFailedSave }: WatchlistChange) {
  const queryClient = useQueryClient();

  function updateShown(update: Change, symbol: string) {
    queryClient.setQueryData(watchlistQuery.queryKey, (symbols) =>
      symbols === undefined ? undefined : update(symbols, symbol),
    );
  }

  async function showAtOnce(symbol: string) {
    await queryClient.cancelQueries({ queryKey: watchlistQuery.queryKey });
    updateShown(change, symbol);
  }

  async function matchStorageOnceAllSaved() {
    if (queryClient.isMutating({ mutationKey: WATCHLIST_KEY }) === 1) {
      await queryClient.invalidateQueries({ queryKey: watchlistQuery.queryKey });
    }
  }

  const { mutate } = useMutation({
    mutationKey: WATCHLIST_KEY,
    mutationFn: (stock: WatchedStock) => save(stock.symbol),
    scope: { id: "watchlist" },
    networkMode: "always",
    onMutate: (stock) => showAtOnce(stock.symbol),
    onError: (_error, stock) => {
      updateShown(undo, stock.symbol);
      onFailedSave(stock);
    },
    onSettled: matchStorageOnceAllSaved,
  });

  return mutate;
}

export function useWatchlistSync() {
  const queryClient = useQueryClient();

  useEffect(() => {
    function readAgainUnlessSaving() {
      if (queryClient.isMutating({ mutationKey: WATCHLIST_KEY }) === 0) {
        void queryClient.invalidateQueries({ queryKey: watchlistQuery.queryKey });
      }
    }

    return subscribeToOtherTabs(readAgainUnlessSaving);
  }, [queryClient]);
}

export function useWatchlist() {
  return useQuery(watchlistQuery);
}

export function useStar({ onFailedSave }: SaveFailure) {
  return useWatchlistChange({
    save: addToWatchlist,
    change: withSymbol,
    undo: withoutSymbol,
    onFailedSave,
  });
}

export function useUnstar({ onFailedSave }: SaveFailure) {
  return useWatchlistChange({
    save: removeFromWatchlist,
    change: withoutSymbol,
    undo: withSymbol,
    onFailedSave,
  });
}
