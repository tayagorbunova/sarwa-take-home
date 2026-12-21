import { SlidersHorizontalIcon } from "@phosphor-icons/react";
import type { MouseEvent } from "react";
import { Navigation, NavigationButton, NavigationLink } from "@/ui/navigation/navigation.tsx";
import { GalleryExample, GalleryExamples } from "./gallery.tsx";
import styles from "./navigation-examples.module.css";

const LINKS = [
  { name: "App", isCurrent: true },
  { name: "Components", isCurrent: false },
  { name: "Docs", isCurrent: false },
];

function stayOnPage(event: MouseEvent) {
  event.preventDefault();
}

export function NavigationExamples() {
  return (
    <GalleryExamples layout="grid">
      <GalleryExample caption="Links">
        <div className={styles.frame}>
          <Navigation label="Example sections">
            {LINKS.map((link) => (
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
      <GalleryExample caption="Button">
        <div className={styles.frame}>
          <NavigationButton icon={SlidersHorizontalIcon}>Demo</NavigationButton>
        </div>
      </GalleryExample>
    </GalleryExamples>
  );
}
