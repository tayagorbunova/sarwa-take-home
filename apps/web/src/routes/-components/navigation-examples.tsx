import { SlidersHorizontalIcon, TranslateIcon } from "@phosphor-icons/react";
import {
  Navigation,
  NavigationButton,
  NavigationIconLink,
  NavigationLink,
} from "@/ui/navigation/navigation.tsx";
import { GalleryExample, GalleryExamples, stayOnPage } from "./gallery.tsx";
import styles from "./navigation-examples.module.css";

const LINKS = [
  { name: "App", isCurrent: true },
  { name: "Components", isCurrent: false },
  { name: "Docs", isCurrent: false },
];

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
      <GalleryExample caption="Link with an icon">
        <div className={styles.frame}>
          <NavigationIconLink href="#" icon={TranslateIcon} onClick={stayOnPage}>
            Language
          </NavigationIconLink>
        </div>
      </GalleryExample>
    </GalleryExamples>
  );
}
