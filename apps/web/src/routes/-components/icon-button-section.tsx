import { MoonIcon, SunIcon } from "@phosphor-icons/react";
import { IconButton } from "@/ui/icon-button/icon-button.tsx";
import { GallerySection } from "./gallery-section.tsx";
import styles from "./icon-button-section.module.css";

const EXAMPLES = [
  { caption: "Sun", label: "Sun example", icon: SunIcon },
  { caption: "Moon", label: "Moon example", icon: MoonIcon },
];

function doNothing() {}

export function IconButtonSection() {
  return (
    <GallerySection
      title="Icon button"
      description="A quiet round button that shows one icon, for actions that need no words, such as switching the theme. Screen readers hear its label instead of the icon. Hover, press or tab to a button to see its other states."
    >
      <div className={styles.examples}>
        {EXAMPLES.map((example) => (
          <figure key={example.caption} className={styles.example}>
            <IconButton label={example.label} icon={example.icon} onClick={doNothing} />
            <figcaption className={styles.caption}>{example.caption}</figcaption>
          </figure>
        ))}
      </div>
    </GallerySection>
  );
}
