import { StarIcon, WarningCircleIcon } from "@phosphor-icons/react";
import type { Stock } from "@sarwa-take-home/contracts";
import { m } from "@/paraglide/messages.js";
import { useActionToast } from "@/ui/toast/toast.tsx";
import { star, unstar } from "./watchlist.ts";

export type WatchedStock = Pick<Stock, "symbol" | "name">;

type ShowActionToast = ReturnType<typeof useActionToast>;

function save(
  change: (symbol: string) => void,
  stock: WatchedStock,
  showActionToast: ShowActionToast,
) {
  try {
    change(stock.symbol);

    return true;
  } catch (error) {
    if (!(error instanceof DOMException)) {
      throw error;
    }

    showActionToast({
      icon: WarningCircleIcon,
      title: m.watchlist_save_failed(),
      description: (
        <span lang="en" translate="no">
          {stock.name}
        </span>
      ),
      actionLabel: m.try_again(),
      onAction: () => save(change, stock, showActionToast),
    });

    return false;
  }
}

export function useStarActions() {
  const showActionToast = useActionToast();

  function starStock(stock: WatchedStock) {
    save(star, stock, showActionToast);
  }

  function unstarWithUndo(stock: WatchedStock) {
    if (!save(unstar, stock, showActionToast)) {
      return false;
    }

    showActionToast({
      icon: StarIcon,
      title: m.watchlist_removed(),
      description: (
        <span lang="en" translate="no">
          {stock.name}
        </span>
      ),
      actionLabel: m.watchlist_undo(),
      onAction: () => starStock(stock),
    });

    return true;
  }

  return { star: starStock, unstar: unstarWithUndo };
}
