import type { MouseEvent } from "react";
import { Navigation, NavigationLink } from "@/ui/navigation/navigation.tsx";
import { GalleryExample, GalleryExamples, GallerySection } from "./gallery-section.tsx";
import styles from "./navigation-section.module.css";

type Example = {
  caption: string;
  label: string;
  links: readonly { name: string; isCurrent: boolean }[];
};

const EXAMPLES: readonly Example[] = [
  {
    caption: "Default, with App as the current section",
    label: "Example sections",
    links: [
      { name: "App", isCurrent: true },
      { name: "Components", isCurrent: false },
      { name: "Docs", isCurrent: false },
    ],
  },
  {
    caption: "Stress: long names and more sections",
    label: "Example sections with long names",
    links: [
      { name: "App", isCurrent: false },
      { name: "Portfolio, performance and statements", isCurrent: true },
      { name: "Components", isCurrent: false },
      { name: "Docs", isCurrent: false },
      { name: "Supercalifragilisticexpialidociousandevenlongerthanthescreen", isCurrent: false },
    ],
  },
];

function stayOnPage(event: MouseEvent) {
  event.preventDefault();
}

export function NavigationSection() {
  return (
    <GallerySection
      title="Navigation"
      description="Links to the site’s sections, with the current one marked. On wide screens it’s a column. On phones it’s a row of pills, with the current one filled in. Resize the window to see both. Hover, press or tab to a link to see its other states."
    >
      <GalleryExamples layout="column">
        {EXAMPLES.map((example) => (
          <GalleryExample key={example.label} caption={example.caption}>
            <div className={styles.frame}>
              <Navigation label={example.label}>
                {example.links.map((link) => (
                  <NavigationLink
                    key={link.name}
                    href="#"
                    aria-current={link.isCurrent && "page"}
                    onClick={stayOnPage}
                  >
                    {link.name}
                  </NavigationLink>
                ))}
              </Navigation>
            </div>
          </GalleryExample>
        ))}
      </GalleryExamples>
    </GallerySection>
  );
}
