import type { MarketState } from "@sarwa-take-home/contracts";
import { type ComponentProps, useEffect, useState } from "react";
import { useDemoSettings } from "@/market/demo/demo-settings.ts";
import { useMarketStatus } from "@/market/live-prices.ts";
import { useHasStockList } from "@/market/stock-list.ts";
import { m } from "@/paraglide/messages.js";
import { type CloseReason, Tip } from "@/ui/tip/tip.tsx";
import { closeHintForVisit, dismissHint, useHintDismissal } from "./hint-dismissal.ts";

type DemoHintProps = Pick<ComponentProps<typeof Tip>, "anchor" | "side" | "align">;

const HINT_DELAY_MS = 2000;

const QUIET_TEXT: Record<Exclude<MarketState, "regular">, () => string> = {
  overnight: m.demo_hint_overnight,
  "pre-market": m.demo_hint_pre_market,
  "after-hours": m.demo_hint_after_hours,
  closed: m.demo_hint_closed,
};

function useListSettled() {
  const hasList = useHasStockList();
  const [isSettled, setIsSettled] = useState(false);

  useEffect(() => {
    if (!hasList) {
      return undefined;
    }

    const timer = setTimeout(() => setIsSettled(true), HINT_DELAY_MS);

    return () => clearTimeout(timer);
  }, [hasList]);

  return isSettled;
}

export function DemoHint({ anchor, side, align }: DemoHintProps) {
  const isSettled = useListSettled();
  const status = useMarketStatus();
  const followsNewYork = useDemoSettings((settings) => settings.hours === "new-york");
  const isDismissed = useHintDismissal((dismissal) => dismissal.isDismissed);
  const isClosedForVisit = useHintDismissal((dismissal) => dismissal.isClosedForVisit);
  const quietState = status === undefined || status.state === "regular" ? undefined : status.state;
  const text = quietState === undefined ? "" : QUIET_TEXT[quietState]();
  const isOpen =
    isSettled && quietState !== undefined && followsNewYork && !isDismissed && !isClosedForVisit;

  function close(reason: CloseReason) {
    if (reason === "dismiss") {
      dismissHint();
    } else {
      closeHintForVisit();
    }
  }

  return (
    <Tip
      anchor={anchor}
      open={isOpen}
      onClose={close}
      text={text}
      dismissLabel={m.demo_hint_dismiss()}
      side={side}
      align={align}
    />
  );
}
