import { useDirection } from "@base-ui/react/direction-provider";
import { Popover as BasePopover } from "@base-ui/react/popover";
import { type ComponentProps, type RefObject, useRef } from "react";
import { SCREEN_EDGE_GAP } from "@/ui/popover/placement.ts";
import styles from "./tip.module.css";

type Positioner = ComponentProps<typeof BasePopover.Positioner>;

export type CloseReason = "dismiss" | "elsewhere";

type TipProps = {
  anchor: RefObject<HTMLElement | null>;
  open: boolean;
  onClose: (reason: CloseReason) => void;
  text: string;
  dismissLabel: string;
  side: NonNullable<Positioner["side"]>;
  align: NonNullable<Positioner["align"]>;
  positionMethod?: Positioner["positionMethod"];
  collisionAvoidance?: Positioner["collisionAvoidance"];
};

const ANCHOR_GAP = 10;

export function Tip({
  anchor,
  open,
  onClose,
  text,
  dismissLabel,
  side,
  align,
  positionMethod,
  collisionAvoidance,
}: TipProps) {
  const direction = useDirection();
  const popup = useRef<HTMLDivElement>(null);
  const returnsFocus = useRef(false);

  function focusAfterClose() {
    return returnsFocus.current ? anchor.current : false;
  }

  function changeOpen(next: boolean, details: BasePopover.Root.ChangeEventDetails) {
    if (next) {
      return;
    }

    const focusInside = popup.current?.contains(document.activeElement) ?? false;

    returnsFocus.current =
      details.reason === "close-press" || (details.reason === "escape-key" && focusInside);
    onClose(details.reason === "close-press" ? "dismiss" : "elsewhere");
  }

  return (
    <BasePopover.Root open={open} onOpenChange={changeOpen}>
      <BasePopover.Portal>
        <BasePopover.Positioner
          dir={direction}
          anchor={anchor}
          side={side}
          align={align}
          positionMethod={positionMethod}
          sideOffset={ANCHOR_GAP}
          collisionPadding={SCREEN_EDGE_GAP}
          collisionAvoidance={collisionAvoidance}
          className={styles.positioner}
        >
          <BasePopover.Popup
            ref={popup}
            initialFocus={false}
            finalFocus={focusAfterClose}
            className={styles.popup}
          >
            <BasePopover.Arrow className={styles.arrow} />
            <BasePopover.Title render={<p />}>{text}</BasePopover.Title>
            <BasePopover.Close className={styles.dismiss}>{dismissLabel}</BasePopover.Close>
          </BasePopover.Popup>
        </BasePopover.Positioner>
      </BasePopover.Portal>
    </BasePopover.Root>
  );
}
