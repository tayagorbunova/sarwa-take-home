import { TranslateIcon } from "@phosphor-icons/react";
import { Button, ButtonLink } from "@/ui/button/button.tsx";
import { GalleryExample, GalleryExamples, stayOnPage } from "./gallery.tsx";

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
      <GalleryExample caption="Link">
        <ButtonLink href="#" icon={TranslateIcon} onClick={stayOnPage}>
          Arabic
        </ButtonLink>
      </GalleryExample>
    </GalleryExamples>
  );
}
