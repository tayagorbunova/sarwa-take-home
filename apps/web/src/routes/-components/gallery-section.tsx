import type { ReactNode } from "react";
import styles from "./gallery-section.module.css";

type GallerySectionProps = {
  title: string;
  description: string;
  children: ReactNode;
};

type GalleryExamplesProps = {
  layout: "row" | "column";
  children: ReactNode;
};

type GalleryExampleProps = {
  caption: string;
  children: ReactNode;
};

export function GallerySection({ title, description, children }: GallerySectionProps) {
  return (
    <section className={styles.section}>
      <div className={styles.heading}>
        <h2 className={styles.title}>{title}</h2>
        <p className={styles.description}>{description}</p>
      </div>
      {children}
    </section>
  );
}

export function GalleryExamples({ layout, children }: GalleryExamplesProps) {
  return (
    <div className={styles.examples} data-layout={layout}>
      {children}
    </div>
  );
}

export function GalleryExample({ caption, children }: GalleryExampleProps) {
  return (
    <figure className={styles.example}>
      {children}
      <figcaption className={styles.caption}>{caption}</figcaption>
    </figure>
  );
}
