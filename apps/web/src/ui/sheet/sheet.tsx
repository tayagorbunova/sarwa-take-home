import { useDirection } from "@base-ui/react/direction-provider";
import { Dialog } from "@base-ui/react/dialog";
import { XIcon } from "@phosphor-icons/react";
import type { ReactElement, ReactNode } from "react";
import { IconButton } from "@/ui/button/button.tsx";
import styles from "./sheet.module.css";

type SheetProps = {
  trigger: ReactElement;
  title: string;
  closeLabel: string;
  onOpenChange?: (open: boolean) => void;
  children: ReactNode;
};

export function Sheet({ trigger, title, closeLabel, onOpenChange, children }: SheetProps) {
  const direction = useDirection();

  return (
    <Dialog.Root onOpenChange={(open) => onOpenChange?.(open)}>
      <Dialog.Trigger render={trigger} />
      <Dialog.Portal>
        <Dialog.Backdrop className={styles.backdrop} />
        <Dialog.Viewport dir={direction} className={styles.viewport}>
          <Dialog.Popup className={styles.popup}>
            <div className={styles.head}>
              <Dialog.Title className={styles.title}>{title}</Dialog.Title>
              <Dialog.Close render={<IconButton label={closeLabel} icon={XIcon} size="small" />} />
            </div>
            <div className={styles.body}>{children}</div>
          </Dialog.Popup>
        </Dialog.Viewport>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
