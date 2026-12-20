import { MoonIcon, SunIcon, XIcon } from "@phosphor-icons/react";
import type { ComponentProps } from "react";
import { IconButton } from "@/ui/icon-button/icon-button.tsx";
import { GalleryExample, GalleryExamples, GallerySection } from "./gallery-section.tsx";

type Example = Pick<ComponentProps<typeof IconButton>, "label" | "icon" | "size"> & {
  caption: string;
};

const EXAMPLES: readonly Example[] = [
  { caption: "Sun", label: "Sun example", icon: SunIcon },
  { caption: "Moon", label: "Moon example", icon: MoonIcon },
  { caption: "Small, as in the search field", label: "Small example", icon: XIcon, size: "small" },
];

function doNothing() {}

export function IconButtonSection() {
  return (
    <GallerySection
      title="Icon button"
      description="A quiet round button that shows one icon, for actions that need no words, such as switching the theme. The small size has a smaller icon but the same space to tap, for a button inside another control. Screen readers hear its label instead of the icon. Hover, press or tab to a button to see its other states."
    >
      <GalleryExamples layout="row">
        {EXAMPLES.map((example) => (
          <GalleryExample key={example.caption} caption={example.caption}>
            <IconButton
              label={example.label}
              icon={example.icon}
              size={example.size}
              onClick={doNothing}
            />
          </GalleryExample>
        ))}
      </GalleryExamples>
    </GallerySection>
  );
}
