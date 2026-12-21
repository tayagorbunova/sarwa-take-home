import { SlidersHorizontalIcon } from "@phosphor-icons/react";
import { DemoPanel } from "@/features/demo-panel";
import { IconButton } from "@/ui/button/button.tsx";
import { GalleryExample, GalleryExamples, GallerySection } from "./gallery-section.tsx";

export function DemoPanelSection() {
  return (
    <GallerySection
      title="Demo panel"
      description="Moves this browser's market clock to other hours, drops the connection or slows the network. It changes this browser's real demo settings, so a choice here carries over to the App page. Opening it dismisses the first-visit hint for good."
    >
      <GalleryExamples layout="row">
        <GalleryExample caption="Opens above its button">
          <DemoPanel
            trigger={<IconButton label="Demo" icon={SlidersHorizontalIcon} />}
            side="top"
            align="center"
          />
        </GalleryExample>
      </GalleryExamples>
    </GallerySection>
  );
}
