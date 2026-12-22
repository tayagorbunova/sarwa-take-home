import { Button as BaseButton } from "@base-ui/react/button";
import { CircleNotchIcon, type Icon as PhosphorIcon } from "@phosphor-icons/react";
import type { ComponentProps } from "react";
import { Tooltip, type TooltipShow } from "@/ui/tooltip/tooltip.tsx";
import styles from "./button.module.css";

type BaseProps = Omit<
  ComponentProps<typeof BaseButton>,
  "className" | "style" | "render" | "children" | "focusableWhenDisabled"
>;

type ButtonProps = BaseProps & {
  children: string;
  pending?: boolean;
};

type IconButtonProps = BaseProps & {
  label: string;
  icon: PhosphorIcon;
  size?: "medium" | "small";
  tooltip?: TooltipShow;
};

type IconLinkProps = Omit<ComponentProps<"a">, "className" | "style" | "children"> & {
  label: string;
  icon: PhosphorIcon;
};

type ButtonLinkProps = Omit<ComponentProps<"a">, "className" | "style" | "children"> & {
  children: string;
  icon: PhosphorIcon;
};

const ICON_WEIGHTS = {
  medium: "regular",
  small: "bold",
} as const;

export function Button({ children, disabled = false, pending = false, ...props }: ButtonProps) {
  return (
    <BaseButton
      {...props}
      disabled={disabled || pending}
      focusableWhenDisabled={pending}
      data-pending={pending || undefined}
      className={`${styles.button} ${styles.text}`}
    >
      {pending && <CircleNotchIcon aria-hidden="true" className={styles.spinner} />}
      {children}
    </BaseButton>
  );
}

export function ButtonLink({ children, icon: Icon, ...props }: ButtonLinkProps) {
  return (
    <a {...props} className={`${styles.button} ${styles.text}`}>
      <Icon aria-hidden="true" className={styles.icon} />
      {children}
    </a>
  );
}

export function IconButton({
  label,
  icon: Icon,
  size = "medium",
  tooltip,
  ...props
}: IconButtonProps) {
  return (
    <Tooltip label={label} show={tooltip}>
      <BaseButton
        {...props}
        aria-label={label}
        data-size={size}
        className={`${styles.button} ${styles.round}`}
      >
        <Icon aria-hidden="true" weight={ICON_WEIGHTS[size]} className={styles.icon} />
      </BaseButton>
    </Tooltip>
  );
}

export function IconLink({ label, icon: Icon, ...props }: IconLinkProps) {
  return (
    <Tooltip label={label}>
      <a {...props} aria-label={label} className={`${styles.button} ${styles.round}`}>
        <Icon aria-hidden="true" weight={ICON_WEIGHTS.medium} className={styles.icon} />
      </a>
    </Tooltip>
  );
}
