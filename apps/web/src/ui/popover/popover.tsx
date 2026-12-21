import { Popover as BasePopover } from "@base-ui/react/popover";
import { XIcon } from "@phosphor-icons/react";
import type { ComponentProps, ReactElement, ReactNode } from "react";
import { IconButton } from "@/ui/button/button.tsx";
import { SCREEN_EDGE_GAP } from "./placement.ts";
import styles from "./popover.module.css";

type Positioner = ComponentProps<typeof BasePopover.Positioner>;

type PopoverProps = {
  trigger: ReactElement;
  title: string;
  description: string;
  closeLabel: string;
  side: NonNullable<Positioner["side"]>;
  align: NonNullable<Positioner["align"]>;
  positionMethod?: Positioner["positionMethod"];
  onOpenChange?: (open: boolean) => void;
  children: ReactNode;
};

const TRIGGER_GAP = 8;

export function Popover({
  trigger,
  title,
  description,
  closeLabel,
  side,
  align,
  positionMethod,
  onOpenChange,
  children,
}: PopoverProps) {
  return (
    <BasePopover.Root onOpenChange={(open) => onOpenChange?.(open)}>
      <BasePopover.Trigger render={trigger} />
      <BasePopover.Portal>
        <BasePopover.Positioner
          side={side}
          align={align}
          positionMethod={positionMethod}
          sideOffset={TRIGGER_GAP}
          collisionPadding={SCREEN_EDGE_GAP}
          className={styles.positioner}
        >
          <BasePopover.Popup className={styles.popup}>
            <div className={styles.head}>
              <BasePopover.Title className={styles.title}>{title}</BasePopover.Title>
              <BasePopover.Description className={styles.description}>
                {description}
              </BasePopover.Description>
              <BasePopover.Close
                render={<IconButton label={closeLabel} icon={XIcon} size="small" />}
              />
            </div>
            {children}
          </BasePopover.Popup>
        </BasePopover.Positioner>
      </BasePopover.Portal>
    </BasePopover.Root>
  );
}
