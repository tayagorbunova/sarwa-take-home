import { type MouseEvent, type ReactNode, useId } from "react";
import styles from "./gallery.module.css";

type GalleryGroupProps = {
  name: string;
  description: ReactNode;
  children: ReactNode;
};

type GalleryEntryProps = {
  name: string;
  children: ReactNode;
};

type GalleryExamplesProps = {
  layout: "grid" | "stack";
  children: ReactNode;
};

type GalleryNoteProps = {
  children: ReactNode;
};

type GalleryExampleProps = {
  caption?: string;
  children: ReactNode;
};

export function stayOnPage(event: MouseEvent) {
  event.preventDefault();
}

export function GalleryGroup({ name, description, children }: GalleryGroupProps) {
  const id = useId();

  return (
    <section aria-labelledby={id} className={styles.group}>
      <div className={styles.heading}>
        <h2 id={id} className={styles.groupName}>
          {name}
        </h2>
        <p className={styles.description}>{description}</p>
      </div>
      {children}
    </section>
  );
}

export function GalleryEntry({ name, children }: GalleryEntryProps) {
  const id = useId();

  return (
    <section aria-labelledby={id} className={styles.entry}>
      <h3 id={id} className={styles.entryName}>
        {name}
      </h3>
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
      {caption && <figcaption className={styles.caption}>{caption}</figcaption>}
      <div className={styles.cell}>{children}</div>
    </figure>
  );
}

export function GalleryNote({ children }: GalleryNoteProps) {
  return <p className={styles.description}>{children}</p>;
}
