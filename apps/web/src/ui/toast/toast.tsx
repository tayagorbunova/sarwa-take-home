import { Toast as BaseToast } from "@base-ui/react/toast";
import type { BaseUIEvent } from "@base-ui/react/types";
import type { Icon as PhosphorIcon } from "@phosphor-icons/react";
import { type KeyboardEvent, type ReactNode, useEffect, useId } from "react";
import { VisuallyHidden } from "@/ui/visually-hidden/visually-hidden.tsx";
import styles from "./toast.module.css";

type ToastRegionProps = {
  label: string;
  container?: HTMLElement;
  children: ReactNode;
};

type ToastProps = {
  icon: PhosphorIcon;
  title: string;
  spokenTitle?: string;
  description: string;
};

type ToastData = Pick<ToastProps, "icon" | "spokenTitle">;

type TitleTextProps = {
  title: ReactNode;
  spokenTitle: string | undefined;
};

type ShownToastProps = {
  toast: BaseToast.Root.ToastObject<ToastData>;
};

const STAYS_OPEN = 0;

function keepOpenOnEscape(event: BaseUIEvent<KeyboardEvent<HTMLDivElement>>) {
  if (event.key === "Escape") {
    event.preventBaseUIHandler();
  }
}

function TitleText({ title, spokenTitle }: TitleTextProps) {
  if (spokenTitle === undefined) {
    return title;
  }

  return (
    <>
      <span aria-hidden="true">{title}</span>
      <VisuallyHidden>{spokenTitle}</VisuallyHidden>
    </>
  );
}

function ShownToast({ toast }: ShownToastProps) {
  const Icon = toast.data?.icon;

  return (
    <BaseToast.Root
      toast={toast}
      swipeDirection={[]}
      onKeyDown={keepOpenOnEscape}
      className={styles.toast}
    >
      {Icon && <Icon aria-hidden="true" className={styles.icon} />}
      <div className={styles.text}>
        <BaseToast.Title render={<p />}>
          <TitleText title={toast.title} spokenTitle={toast.data?.spokenTitle} />
        </BaseToast.Title>
        <BaseToast.Description className={styles.description} />
      </div>
    </BaseToast.Root>
  );
}

function ShownToasts() {
  const { toasts } = BaseToast.useToastManager<ToastData>();

  return toasts.map((toast) => <ShownToast key={toast.id} toast={toast} />);
}

export function ToastRegion({ label, container, children }: ToastRegionProps) {
  return (
    <BaseToast.Provider>
      {children}
      <BaseToast.Portal container={container}>
        <BaseToast.Viewport aria-label={label} className={styles.viewport}>
          <ShownToasts />
        </BaseToast.Viewport>
      </BaseToast.Portal>
    </BaseToast.Provider>
  );
}

export function Toast({ icon, title, spokenTitle, description }: ToastProps) {
  const { add, close } = BaseToast.useToastManager<ToastData>();
  const id = useId();

  useEffect(() => {
    add({ id, title, description, timeout: STAYS_OPEN, data: { icon, spokenTitle } });
  }, [add, id, icon, title, spokenTitle, description]);

  useEffect(() => () => close(id), [close, id]);

  return null;
}
