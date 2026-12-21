import { useDirection } from "@base-ui/react/direction-provider";
import { Tooltip as BaseTooltip } from "@base-ui/react/tooltip";
import { type ReactElement, useState } from "react";
import styles from "./tooltip.module.css";

export type TooltipShow = "on-hover" | "always" | "never";

type TooltipProps = {
  label: string;
  show?: TooltipShow;
  children: ReactElement;
};

const ANCHOR_GAP = 6;

const NO_FLIP = { side: "none" } as const;

export const TooltipProvider = BaseTooltip.Provider;

export function Tooltip({ label, show = "on-hover", children }: TooltipProps) {
  const direction = useDirection();
  const [isTriggered, setIsTriggered] = useState(false);
  const isPinned = show === "always";
  const collisionAvoidance = isPinned ? NO_FLIP : undefined;

  if (show === "never" && isTriggered) {
    setIsTriggered(false);
  }

  return (
    <BaseTooltip.Root open={isPinned || isTriggered} onOpenChange={setIsTriggered}>
      <BaseTooltip.Trigger render={children} />
      <BaseTooltip.Portal>
        <BaseTooltip.Positioner
          dir={direction}
          side="top"
          sideOffset={ANCHOR_GAP}
          collisionAvoidance={collisionAvoidance}
          className={styles.positioner}
        >
          <BaseTooltip.Popup className={styles.popup}>{label}</BaseTooltip.Popup>
        </BaseTooltip.Positioner>
      </BaseTooltip.Portal>
    </BaseTooltip.Root>
  );
}
