import { useState } from "react";
import { STAR_GROUP_CLASS, StarButton } from "@/ui/star-button/star-button.tsx";
import { GalleryExample, GalleryExamples, GallerySection } from "./gallery-section.tsx";
import styles from "./star-button-section.module.css";

type ExampleStarProps = {
  name: string;
  startsStarred: boolean;
};

const ROWS: readonly ExampleStarProps[] = [
  { name: "Apple", startsStarred: true },
  { name: "Microsoft", startsStarred: false },
  { name: "NVIDIA", startsStarred: false },
];

function ExampleStar({ name, startsStarred }: ExampleStarProps) {
  const [isStarred, setIsStarred] = useState(startsStarred);

  return (
    <StarButton
      label={`Watch ${name}`}
      isStarred={isStarred}
      onStar={() => setIsStarred(true)}
      onUnstar={() => setIsStarred(false)}
    />
  );
}

export function StarButtonSection() {
  return (
    <GallerySection
      title="Star button"
      description="Adds a stock to the watchlist, or takes it out. A starred star is in the text colour and an unstarred one grey. Inside a row, an unstarred star rests at 70% until the row is hovered or holds focus; on touch screens it always shows in full. Hovering a starred star turns it grey, as a hint that a click takes it out. Screen readers hear its label and whether it's pressed."
    >
      <GalleryExamples layout="row">
        <GalleryExample caption="Not starred">
          <ExampleStar name="Tesla" startsStarred={false} />
        </GalleryExample>
        <GalleryExample caption="Starred">
          <ExampleStar name="Visa" startsStarred={true} />
        </GalleryExample>
      </GalleryExamples>
      <GalleryExamples layout="column">
        <GalleryExample caption="In rows, resting until the row is hovered or focused">
          <ul role="list" className={styles.rows}>
            {ROWS.map((row) => (
              <li key={row.name} className={`${styles.row} ${STAR_GROUP_CLASS}`}>
                <span>{row.name}</span>
                <ExampleStar name={row.name} startsStarred={row.startsStarred} />
              </li>
            ))}
          </ul>
        </GalleryExample>
      </GalleryExamples>
    </GallerySection>
  );
}
