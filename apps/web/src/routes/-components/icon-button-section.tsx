import { MoonIcon, SunIcon } from "@phosphor-icons/react";
import { IconButton } from "@/ui/icon-button/icon-button.tsx";
import { GalleryExample, GalleryExamples, GallerySection } from "./gallery-section.tsx";

const EXAMPLES = [
  { caption: "Sun", label: "Sun example", icon: SunIcon },
  { caption: "Moon", label: "Moon example", icon: MoonIcon },
];

function doNothing() {}

export function IconButtonSection() {
  return (
    <GallerySection
      title="Icon button"
      description="A quiet round button that shows one icon, for actions that need no words, such as switching the theme. Screen readers hear its label instead of the icon. Hover, press or tab to a button to see its other states."
    >
      <GalleryExamples layout="row">
        {EXAMPLES.map((example) => (
          <GalleryExample key={example.caption} caption={example.caption}>
            <IconButton label={example.label} icon={example.icon} onClick={doNothing} />
          </GalleryExample>
        ))}
      </GalleryExamples>
    </GallerySection>
  );
}
