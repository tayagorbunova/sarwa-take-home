import { useState } from "react";
import { Button } from "@/ui/button/button.tsx";
import { Sheet } from "@/ui/sheet/sheet.tsx";
import { Switch } from "@/ui/switch/switch.tsx";
import { GalleryExample, GalleryExamples } from "./gallery.tsx";

export function SheetExamples() {
  const [slowsNetwork, setSlowsNetwork] = useState(false);

  return (
    <GalleryExamples layout="grid">
      <GalleryExample>
        <Sheet trigger={<Button>Open menu</Button>} title="Menu" closeLabel="Close">
          <Switch
            label="Slow network"
            description="Prices arrive about 8 sec late"
            checked={slowsNetwork}
            onCheckedChange={setSlowsNetwork}
          />
        </Sheet>
      </GalleryExample>
    </GalleryExamples>
  );
}
