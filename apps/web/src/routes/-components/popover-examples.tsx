import { SlidersHorizontalIcon } from "@phosphor-icons/react";
import { useState } from "react";
import { IconButton } from "@/ui/button/button.tsx";
import { Popover } from "@/ui/popover/popover.tsx";
import { Switch } from "@/ui/switch/switch.tsx";
import { GalleryExample, GalleryExamples } from "./gallery.tsx";

export function PopoverExamples() {
  const [slowsNetwork, setSlowsNetwork] = useState(false);

  return (
    <GalleryExamples layout="grid">
      <GalleryExample>
        <Popover
          trigger={<IconButton label="Demo" icon={SlidersHorizontalIcon} />}
          title="Demo"
          description="Changes only what this browser shows"
          closeLabel="Close"
          side="bottom"
          align="start"
        >
          <Switch
            label="Slow network"
            description="Prices arrive about 8 sec late"
            checked={slowsNetwork}
            onCheckedChange={setSlowsNetwork}
          />
        </Popover>
      </GalleryExample>
    </GalleryExamples>
  );
}
