import { SlidersHorizontalIcon } from "@phosphor-icons/react";
import { useRef } from "react";
import { DemoHint, DemoPanel } from "@/features/demo-panel";
import { m } from "@/paraglide/messages.js";
import { useMediaQuery } from "@/shared/use-media-query.ts";
import { IconButton } from "@/ui/button/button.tsx";
import { NavigationButton } from "@/ui/navigation/navigation.tsx";

const WIDE = "(width >= 48rem)";

export function FrameDemo() {
  const isWide = useMediaQuery(WIDE);
  const opener = useRef<HTMLButtonElement>(null);
  const side = isWide ? "inline-end" : "top";
  const align = isWide ? "start" : "center";
  const trigger = isWide ? (
    <NavigationButton ref={opener} icon={SlidersHorizontalIcon}>
      {m.demo_title()}
    </NavigationButton>
  ) : (
    <IconButton ref={opener} label={m.demo_title()} icon={SlidersHorizontalIcon} />
  );

  return (
    <>
      <DemoPanel trigger={trigger} side={side} align={align} positionMethod="fixed" />
      <DemoHint key={side} anchor={opener} side={side} align={align} positionMethod="fixed" />
    </>
  );
}
