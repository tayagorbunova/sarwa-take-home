import { FlaskIcon, SlidersHorizontalIcon } from "@phosphor-icons/react";
import { useSyncExternalStore } from "react";
import { DemoPopover } from "./demo-panel.tsx";
import styles from "./demo-triggers.module.css";

export const ICONS = ["sliders", "flask"] as const;

export type DemoIconName = (typeof ICONS)[number];

export const LABELS = ["icon and text", "icon only"] as const;

export type Label = (typeof LABELS)[number];

const NARROW = "(width < 48rem)";

const TRIGGER_TEXT = "Demo";

type IconProps = {
  name: DemoIconName;
};

type NavDemoProps = {
  icon: DemoIconName;
  label: Label;
  showsHint: boolean;
};

function subscribeToWidth(listener: () => void) {
  const query = window.matchMedia(NARROW);

  query.addEventListener("change", listener);

  return () => query.removeEventListener("change", listener);
}

function useIsNarrow() {
  return useSyncExternalStore(
    subscribeToWidth,
    () => window.matchMedia(NARROW).matches,
    () => false,
  );
}

function DemoIcon({ name }: IconProps) {
  const Icon = name === "flask" ? FlaskIcon : SlidersHorizontalIcon;

  return <Icon aria-hidden="true" className={styles.icon} />;
}

export function NavDemo({ icon, label, showsHint }: NavDemoProps) {
  const isNarrow = useIsNarrow();
  const iconOnly = isNarrow || label === "icon only";
  const side = isNarrow ? "top" : "inline-end";

  return (
    <DemoPopover
      triggerClassName={styles.nav}
      triggerLabel={iconOnly ? TRIGGER_TEXT : undefined}
      side={side}
      align={isNarrow ? "center" : "end"}
      hintSide={side}
      showsHint={showsHint}
    >
      <DemoIcon name={icon} />
      {!iconOnly && <span>{TRIGGER_TEXT}</span>}
    </DemoPopover>
  );
}
