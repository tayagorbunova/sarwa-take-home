import { Button } from "@/ui/button/button.tsx";
import { GalleryExample, GalleryExamples, GallerySection } from "./gallery-section.tsx";
import styles from "./button-section.module.css";

function doNothing() {}

export function ButtonSection() {
  return (
    <GallerySection
      title="Button"
      description="A quiet button with a word or two, such as Try again after something fails to load. It has no fill until you hover or press it. Hover, press or tab to a button to see its other states."
    >
      <GalleryExamples layout="row">
        <GalleryExample caption="Default">
          <Button onClick={doNothing}>Try again</Button>
        </GalleryExample>
        <GalleryExample caption="Beside the message it belongs to">
          <div className={styles.failure}>
            <p className={styles.message}>Couldn’t load stocks</p>
            <Button onClick={doNothing}>Try again</Button>
          </div>
        </GalleryExample>
        <GalleryExample caption="Stress: a long label in a narrow space">
          <div className={styles.narrow}>
            <Button onClick={doNothing}>Try loading the whole list of stocks again</Button>
          </div>
        </GalleryExample>
      </GalleryExamples>
    </GallerySection>
  );
}
