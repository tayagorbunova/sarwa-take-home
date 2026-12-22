import { ChartBarIcon, FileTextIcon, ListIcon, SquaresFourIcon } from "@phosphor-icons/react";
import { Navigation, NavigationButton, NavigationLink } from "@/ui/navigation/navigation.tsx";
import { GalleryExample, GalleryExamples, stayOnPage } from "./gallery.tsx";
import styles from "./navigation-examples.module.css";

const LINKS = [
  { name: "App", icon: ChartBarIcon, isCurrent: true },
  { name: "Components", icon: SquaresFourIcon, isCurrent: false },
  { name: "Docs", icon: FileTextIcon, isCurrent: false },
];

export function NavigationExamples() {
  return (
    <GalleryExamples layout="grid">
      <GalleryExample>
        <div className={styles.frame}>
          <Navigation label="Example sections">
            {LINKS.map((link) => (
              <NavigationLink
                key={link.name}
                href="#"
                icon={link.icon}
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
        <NavigationButton icon={ListIcon}>Menu</NavigationButton>
      </GalleryExample>
    </GalleryExamples>
  );
}
