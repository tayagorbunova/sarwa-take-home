import { MoonIcon } from "@phosphor-icons/react";
import { IconButton } from "@/ui/button/button.tsx";
import { GalleryExample, GalleryExamples } from "./gallery.tsx";
import styles from "./tooltip-examples.module.css";

export function TooltipExamples() {
  return (
    <GalleryExamples layout="grid">
      <GalleryExample>
        <div className={styles.frame}>
          <IconButton label="Moon example" icon={MoonIcon} tooltip="always" />
        </div>
      </GalleryExample>
    </GalleryExamples>
  );
}
