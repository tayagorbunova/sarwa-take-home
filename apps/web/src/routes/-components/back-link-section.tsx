import type { MouseEvent } from "react";
import { BackLink } from "@/ui/back-link/back-link.tsx";
import { GalleryExample, GalleryExamples, GallerySection } from "./gallery-section.tsx";

function stayOnPage(event: MouseEvent) {
  event.preventDefault();
}

export function BackLinkSection() {
  return (
    <GallerySection
      title="Back link"
      description="Goes up to the page above, such as from a stock to the list."
    >
      <GalleryExamples layout="column">
        <GalleryExample caption="Default">
          <BackLink href="#" onClick={stayOnPage}>
            Stocks
          </BackLink>
        </GalleryExample>
      </GalleryExamples>
    </GallerySection>
  );
}
