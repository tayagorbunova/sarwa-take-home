import { type ComponentProps, useEffect, useState } from "react";
import { useHasStockList } from "@/market/stock-list.ts";
import { m } from "@/paraglide/messages.js";
import { type CloseReason, Tip } from "@/ui/tip/tip.tsx";
import { closeHintForVisit, dismissHint, useHintDismissal } from "./hint-dismissal.ts";

type DemoHintProps = Pick<
  ComponentProps<typeof Tip>,
  "anchor" | "open" | "side" | "align" | "positionMethod"
>;

const HINT_DELAY_MS = 2000;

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

export function useIsHintOpen() {
  const isSettled = useListSettled();
  const isDismissed = useHintDismissal((dismissal) => dismissal.isDismissed);
  const isClosedForVisit = useHintDismissal((dismissal) => dismissal.isClosedForVisit);

  return isSettled && !isDismissed && !isClosedForVisit;
}

export function DemoHint({ anchor, open, side, align, positionMethod }: DemoHintProps) {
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
      open={open}
      onClose={close}
      text={m.demo_hint()}
      dismissLabel={m.demo_hint_dismiss()}
      side={side}
      align={align}
      positionMethod={positionMethod}
    />
  );
}
