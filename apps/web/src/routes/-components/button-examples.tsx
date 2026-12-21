import { Button } from "@/ui/button/button.tsx";
import { GalleryExample, GalleryExamples } from "./gallery.tsx";

export function ButtonExamples() {
  return (
    <GalleryExamples layout="grid">
      <GalleryExample>
        <Button>Try again</Button>
      </GalleryExample>
      <GalleryExample caption="Pending">
        <Button pending>Try again</Button>
      </GalleryExample>
      <GalleryExample caption="Disabled">
        <Button disabled>Try again</Button>
      </GalleryExample>
    </GalleryExamples>
  );
}
