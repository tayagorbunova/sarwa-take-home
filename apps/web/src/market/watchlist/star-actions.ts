import { StarIcon, WarningCircleIcon } from "@phosphor-icons/react";
import { m } from "@/paraglide/messages.js";
import { useActionToast } from "@/ui/toast/toast.tsx";
import { useStar, useUnstar, type WatchedStock } from "./watchlist.ts";

export function useStarActions() {
  const showActionToast = useActionToast();

  function showFailedSave(stock: WatchedStock, retry: (stock: WatchedStock) => void) {
    showActionToast({
      icon: WarningCircleIcon,
      title: m.watchlist_save_failed(),
      description: stock.name,
      actionLabel: m.try_again(),
      onAction: () => retry(stock),
    });
  }

  const star = useStar({ onFailedSave: (stock) => showFailedSave(stock, star) });
  const unstar = useUnstar({ onFailedSave: (stock) => showFailedSave(stock, unstar) });

  function unstarWithUndo(stock: WatchedStock) {
    unstar(stock);
    showActionToast({
      icon: StarIcon,
      title: m.watchlist_removed(),
      description: stock.name,
      actionLabel: m.watchlist_undo(),
      onAction: () => star(stock),
    });
  }

  return { star, unstar: unstarWithUndo };
}
