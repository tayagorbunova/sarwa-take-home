import type { MouseEvent } from "react";
import { BackLink } from "@/ui/back-link/back-link.tsx";
import { GalleryExample, GalleryExamples } from "./gallery.tsx";

function stayOnPage(event: MouseEvent) {
  event.preventDefault();
}

export function BackLinkExamples() {
  return (
    <GalleryExamples layout="grid">
      <GalleryExample>
        <BackLink href="#" onClick={stayOnPage}>
          Stocks
        </BackLink>
      </GalleryExample>
    </GalleryExamples>
  );
}
