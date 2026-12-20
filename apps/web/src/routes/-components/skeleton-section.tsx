import { Skeleton } from "@/ui/skeleton/skeleton.tsx";
import { GalleryExample, GalleryExamples, GallerySection } from "./gallery-section.tsx";
import styles from "./skeleton-section.module.css";

export function SkeletonSection() {
  return (
    <GallerySection
      title="Skeleton"
      description="A grey bar that holds the place of text while it loads. It’s as tall as one line of the text around it, so nothing moves when the text arrives. Screen readers skip it: the loading area announces once instead. It doesn’t shimmer."
    >
      <GalleryExamples layout="row">
        <GalleryExample caption="A stock’s name and symbol, then their placeholders">
          <div className={styles.pair}>
            <div className={styles.lines}>
              <span>Apple</span>
              <span className={styles.small}>AAPL</span>
            </div>
            <div className={styles.lines}>
              <Skeleton width="5rem" />
              <div className={styles.small}>
                <Skeleton width="3rem" />
              </div>
            </div>
          </div>
        </GalleryExample>
        <GalleryExample caption="Stress: wider than its space, so it shrinks to fit">
          <div className={styles.narrow}>
            <Skeleton width="40rem" />
          </div>
        </GalleryExample>
      </GalleryExamples>
    </GallerySection>
  );
}
