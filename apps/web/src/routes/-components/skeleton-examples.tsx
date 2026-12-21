import { Skeleton } from "@/ui/skeleton/skeleton.tsx";
import { GalleryExample, GalleryExamples } from "./gallery.tsx";
import styles from "./skeleton-examples.module.css";

export function SkeletonExamples() {
  return (
    <GalleryExamples layout="grid">
      <GalleryExample>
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
    </GalleryExamples>
  );
}
