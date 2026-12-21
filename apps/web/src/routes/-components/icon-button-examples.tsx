import { SunIcon } from "@phosphor-icons/react";
import { IconButton } from "@/ui/button/button.tsx";
import { GalleryExample, GalleryExamples } from "./gallery.tsx";

export function IconButtonExamples() {
  return (
    <GalleryExamples layout="grid">
      <GalleryExample>
        <IconButton label="Sun example" icon={SunIcon} />
      </GalleryExample>
      <GalleryExample caption="Disabled">
        <IconButton label="Disabled example" icon={SunIcon} disabled />
      </GalleryExample>
    </GalleryExamples>
  );
}
