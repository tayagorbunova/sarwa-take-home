import { SunIcon, TranslateIcon } from "@phosphor-icons/react";
import { IconButton, IconLink } from "@/ui/button/button.tsx";
import { GalleryExample, GalleryExamples, stayOnPage } from "./gallery.tsx";

export function IconButtonExamples() {
  return (
    <GalleryExamples layout="grid">
      <GalleryExample>
        <IconButton label="Sun example" icon={SunIcon} />
      </GalleryExample>
      <GalleryExample caption="Disabled">
        <IconButton label="Disabled example" icon={SunIcon} disabled />
      </GalleryExample>
      <GalleryExample caption="Link">
        <IconLink href="#" label="Link example" icon={TranslateIcon} onClick={stayOnPage} />
      </GalleryExample>
    </GalleryExamples>
  );
}
