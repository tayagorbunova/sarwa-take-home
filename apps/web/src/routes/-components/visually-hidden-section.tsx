import { CaretUpIcon, MagnifyingGlassIcon } from "@phosphor-icons/react";
import { VisuallyHidden } from "@/ui/visually-hidden/visually-hidden.tsx";
import { GalleryExample, GalleryExamples, GallerySection } from "./gallery-section.tsx";
import styles from "./visually-hidden-section.module.css";

export function VisuallyHiddenSection() {
  return (
    <GallerySection
      title="Visually hidden"
      description="Words that screen readers hear but the screen doesn’t show, such as a name for an icon or an announcement. If something inside can take keyboard focus, it shows while it has focus."
    >
      <GalleryExamples layout="column">
        <GalleryExample caption="An icon with hidden words. Screen readers hear “Search stocks”.">
          <span className={styles.example}>
            <MagnifyingGlassIcon aria-hidden="true" className={styles.icon} />
            <VisuallyHidden>Search stocks</VisuallyHidden>
          </span>
        </GalleryExample>
        <GalleryExample caption="A caret that’s named in words. Screen readers hear “Up 1.20%”.">
          <span className={styles.example}>
            <VisuallyHidden>{"Up "}</VisuallyHidden>
            <CaretUpIcon aria-hidden="true" />
            1.20%
          </span>
        </GalleryExample>
        <GalleryExample caption="A hidden button that shows while it has focus. Tab to it to see it.">
          <VisuallyHidden>
            <button type="button">Skip to the list</button>
          </VisuallyHidden>
        </GalleryExample>
        <GalleryExample caption="Stress: a long hidden sentence. The word beside it keeps its place, and nothing spills out.">
          <span className={styles.example}>
            Price{" "}
            <VisuallyHidden>
              The price is updated live from the market every few seconds, and the change compares
              it with the last trading day’s closing price.
            </VisuallyHidden>
          </span>
        </GalleryExample>
      </GalleryExamples>
    </GallerySection>
  );
}
