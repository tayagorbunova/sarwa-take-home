import { BackLink } from "@/ui/back-link/back-link.tsx";
import { GalleryExample, GalleryExamples, stayOnPage } from "./gallery.tsx";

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
