import { ThemeSwitch } from "@/features/theme";
import { ColourSection } from "./colour-section.tsx";
import styles from "./components-page.module.css";
import { IconButtonSection } from "./icon-button-section.tsx";
import { MotionSection } from "./motion-section.tsx";
import { NavigationSection } from "./navigation-section.tsx";
import { SegmentedControlSection } from "./segmented-control-section.tsx";
import { ShapeSection } from "./shape-section.tsx";
import { TypeSection } from "./type-section.tsx";

export function ComponentsPage() {
  return (
    <main className={styles.page}>
      <header className={styles.header}>
        <div className={styles.intro}>
          <h1 className={styles.title}>Components</h1>
          <p className={styles.lead}>
            The design tokens and components of the Sarwa take-home, in their main states.
          </p>
        </div>
        <ThemeSwitch />
      </header>

      <ColourSection />
      <TypeSection />
      <ShapeSection />
      <MotionSection />
      <SegmentedControlSection />
      <IconButtonSection />
      <NavigationSection />
    </main>
  );
}
