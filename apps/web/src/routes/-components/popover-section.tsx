import { SlidersHorizontalIcon } from "@phosphor-icons/react";
import { type ComponentProps, useState } from "react";
import { Button, IconButton } from "@/ui/button/button.tsx";
import { Popover } from "@/ui/popover/popover.tsx";
import { RadioGroup } from "@/ui/radio-group/radio-group.tsx";
import { Switch } from "@/ui/switch/switch.tsx";
import { GalleryExample, GalleryExamples, GallerySection } from "./gallery-section.tsx";

type Placement = Pick<ComponentProps<typeof Popover>, "side" | "align">;

const HOURS = [
  { value: "follow", label: "Follow New York time", description: "Market closed now" },
  { value: "overnight", label: "Overnight" },
  { value: "pre-market", label: "Pre-market" },
  { value: "regular", label: "Regular" },
  { value: "after-hours", label: "After hours" },
  { value: "closed", label: "Closed" },
] as const;

type Hours = (typeof HOURS)[number]["value"];

function DemoSettings() {
  const [hours, setHours] = useState<Hours>("follow");
  const [dropsConnection, setDropsConnection] = useState(false);
  const [slowsNetwork, setSlowsNetwork] = useState(false);

  return (
    <>
      <RadioGroup label="Market hours" options={HOURS} value={hours} onValueChange={setHours} />
      <div>
        <Switch
          label="Drop connection"
          description="Stays down until you turn it off"
          checked={dropsConnection}
          onCheckedChange={setDropsConnection}
        />
        <Switch
          label="Slow network"
          description="Prices arrive about 8 sec late"
          checked={slowsNetwork}
          onCheckedChange={setSlowsNetwork}
        />
      </div>
    </>
  );
}

function DemoPopover({ side, align }: Placement) {
  return (
    <Popover
      trigger={<IconButton label="Demo" icon={SlidersHorizontalIcon} />}
      title="Demo"
      description="Changes only what this browser shows"
      closeLabel="Close"
      side={side}
      align={align}
    >
      <DemoSettings />
    </Popover>
  );
}

export function PopoverSection() {
  return (
    <GallerySection
      title="Popover"
      description="A panel that opens from a button, with a title, a line under it and a close button, such as the demo settings. It opens beside its button and moves to stay on screen. Close it with the cross, the Escape key, a click outside or its button again. Click a button below, or tab to it and press Enter, to open it."
    >
      <GalleryExamples layout="row">
        <GalleryExample caption="Above, as on phones">
          <DemoPopover side="top" align="center" />
        </GalleryExample>
        <GalleryExample caption="Beside, as on desktop">
          <DemoPopover side="inline-end" align="end" />
        </GalleryExample>
        <GalleryExample caption="Stress: a title, line and content longer than the panel">
          <Popover
            trigger={<Button>Open the long one</Button>}
            title="Settings for what every page of this browser shows, whatever the real time is"
            description="Changes only what this browser shows, and goes back to New York time when the page reloads, so nothing sticks for the next person who opens it"
            closeLabel="Close"
            side="bottom"
            align="start"
          >
            <DemoSettings />
          </Popover>
        </GalleryExample>
      </GalleryExamples>
    </GallerySection>
  );
}
