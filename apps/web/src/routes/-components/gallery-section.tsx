import type { ReactNode } from "react";
import styles from "./gallery-section.module.css";

type GallerySectionProps = {
  title: string;
  description: string;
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
