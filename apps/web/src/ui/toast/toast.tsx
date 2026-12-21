import { Toast as BaseToast } from "@base-ui/react/toast";
import type { BaseUIEvent } from "@base-ui/react/types";
import type { Icon as PhosphorIcon } from "@phosphor-icons/react";
import { type KeyboardEvent, type ReactNode, useEffect, useId } from "react";
import { Button } from "@/ui/button/button.tsx";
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

type ActionToast = Omit<ToastProps, "spokenTitle" | "description"> & {
  description: ReactNode;
  actionLabel: string;
  onAction: () => void;
  staysOpen?: boolean;
};

type ToastData =
  | ({ kind: "status" } & Pick<ToastProps, "icon" | "spokenTitle">)
  | ({ kind: "action" } & Pick<ActionToast, "icon" | "actionLabel" | "onAction">);

type TitleTextProps = {
  title: ReactNode;
  spokenTitle: string | undefined;
};

type ShownToastProps = {
  toast: BaseToast.Root.ToastObject<ToastData>;
};

type ToastActionProps = Pick<ActionToast, "actionLabel" | "onAction"> & {
  toastId: string;
};

const STAYS_OPEN = 0;

const ACTION_TOAST_ID = "action";

const ACTION_TOAST_TIMEOUT = 10_000;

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

function ToastAction({ toastId, actionLabel, onAction }: ToastActionProps) {
  const { close } = BaseToast.useToastManager<ToastData>();

  function runAction() {
    onAction();
    close(toastId);
  }

  return (
    <div className={styles.action}>
      <Button onClick={runAction}>{actionLabel}</Button>
    </div>
  );
}

function ShownToast({ toast }: ShownToastProps) {
  const Icon = toast.data?.icon;
  const spokenTitle = toast.data?.kind === "status" ? toast.data.spokenTitle : undefined;

  function keepStatusOpenOnEscape(event: BaseUIEvent<KeyboardEvent<HTMLDivElement>>) {
    if (toast.data?.kind === "status" && event.key === "Escape") {
      event.preventBaseUIHandler();
    }
  }

  return (
    <BaseToast.Root
      toast={toast}
      swipeDirection={[]}
      onKeyDown={keepStatusOpenOnEscape}
      className={styles.toast}
    >
      {Icon && <Icon aria-hidden="true" className={styles.icon} />}
      <div className={styles.text}>
        <BaseToast.Title render={<p />}>
          <TitleText title={toast.title} spokenTitle={spokenTitle} />
        </BaseToast.Title>
        <BaseToast.Description className={styles.description} />
      </div>
      {toast.data?.kind === "action" && (
        <ToastAction
          toastId={toast.id}
          actionLabel={toast.data.actionLabel}
          onAction={toast.data.onAction}
        />
      )}
    </BaseToast.Root>
  );
}

function shownKey(toast: ShownToastProps["toast"]) {
  if (toast.data?.kind === "action") {
    return `${toast.id}-${toast.updateKey}`;
  }

  return toast.id;
}

function ShownToasts() {
  const { toasts } = BaseToast.useToastManager<ToastData>();

  return toasts.map((toast) => <ShownToast key={shownKey(toast)} toast={toast} />);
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
    add({
      id,
      title,
      description,
      timeout: STAYS_OPEN,
      data: { kind: "status", icon, spokenTitle },
    });
  }, [add, id, icon, title, spokenTitle, description]);

  useEffect(() => () => close(id), [close, id]);

  return null;
}

export function useActionToast() {
  const { add } = BaseToast.useToastManager<ToastData>();

  function showActionToast({
    icon,
    title,
    description,
    actionLabel,
    onAction,
    staysOpen,
  }: ActionToast) {
    add({
      id: ACTION_TOAST_ID,
      title,
      description,
      timeout: staysOpen ? STAYS_OPEN : ACTION_TOAST_TIMEOUT,
      data: { kind: "action", icon, actionLabel, onAction },
    });
  }

  return showActionToast;
}
