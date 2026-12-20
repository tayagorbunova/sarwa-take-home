import styles from "./skeleton.module.css";

type SkeletonProps = {
  width: `${number}rem`;
};

export function Skeleton({ width }: SkeletonProps) {
  return <span aria-hidden="true" className={styles.bar} style={{ inlineSize: width }} />;
}
