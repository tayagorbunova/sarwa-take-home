import { GearIcon } from "@phosphor-icons/react";
import { useRef } from "react";
import { DemoHint, DemoPanel, useIsHintOpen } from "@/features/demo-panel";
import { m } from "@/paraglide/messages.js";
import { IconButton } from "@/ui/button/button.tsx";

export function FrameDemo() {
  const opener = useRef<HTMLButtonElement>(null);
  const isHintOpen = useIsHintOpen();
  const tooltip = isHintOpen ? "never" : "on-hover";
  const trigger = (
    <IconButton ref={opener} label={m.demo_settings()} icon={GearIcon} tooltip={tooltip} />
  );

  return (
    <>
      <DemoPanel trigger={trigger} side="top" align="start" positionMethod="fixed" />
      <DemoHint anchor={opener} open={isHintOpen} side="top" align="start" positionMethod="fixed" />
    </>
  );
}
