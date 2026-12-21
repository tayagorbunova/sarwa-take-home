import { useState } from "react";
import { StarButton } from "@/ui/star-button/star-button.tsx";
import { GalleryExample, GalleryExamples } from "./gallery.tsx";

type ExampleStarProps = {
  name: string;
  startsStarred: boolean;
  disabled?: boolean;
};

function ExampleStar({ name, startsStarred, disabled = false }: ExampleStarProps) {
  const [isStarred, setIsStarred] = useState(startsStarred);

  return (
    <StarButton
      label={`Watch ${name}`}
      isStarred={isStarred}
      onStar={() => setIsStarred(true)}
      onUnstar={() => setIsStarred(false)}
      disabled={disabled}
    />
  );
}

export function StarButtonExamples() {
  return (
    <GalleryExamples layout="grid">
      <GalleryExample caption="Not starred">
        <ExampleStar name="Tesla" startsStarred={false} />
      </GalleryExample>
      <GalleryExample caption="Starred">
        <ExampleStar name="Visa" startsStarred={true} />
      </GalleryExample>
      <GalleryExample caption="Disabled">
        <ExampleStar name="Visa" startsStarred={true} disabled />
      </GalleryExample>
    </GalleryExamples>
  );
}
