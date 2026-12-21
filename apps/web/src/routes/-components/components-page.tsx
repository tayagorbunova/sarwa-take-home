import { ButtonSection } from "./button-section.tsx";
import { ChangeTextSection } from "./change-text-section.tsx";
import { ColourSection } from "./colour-section.tsx";
import { ConnectionStatusSection } from "./connection-status-section.tsx";
import { DemoPanelSection } from "./demo-panel-section.tsx";
import styles from "./components-page.module.css";
import { FlashingPriceSection } from "./flashing-price-section.tsx";
import { IconButtonSection } from "./icon-button-section.tsx";
import { MarketStatusSection } from "./market-status-section.tsx";
import { MotionSection } from "./motion-section.tsx";
import { NavigationSection } from "./navigation-section.tsx";
import { PopoverSection } from "./popover-section.tsx";
import { RadioGroupSection } from "./radio-group-section.tsx";
import { TipSection } from "./tip-section.tsx";
import { SearchFieldSection } from "./search-field-section.tsx";
import { SegmentedControlSection } from "./segmented-control-section.tsx";
import { ShapeSection } from "./shape-section.tsx";
import { SkeletonSection } from "./skeleton-section.tsx";
import { SparklineSection } from "./sparkline-section.tsx";
import { StarButtonSection } from "./star-button-section.tsx";
import { StockListSection } from "./stock-list-section.tsx";
import { StockLogoSection } from "./stock-logo-section.tsx";
import { SwitchSection } from "./switch-section.tsx";
import { ToastSection } from "./toast-section.tsx";
import { TypeSection } from "./type-section.tsx";
import { VisuallyHiddenSection } from "./visually-hidden-section.tsx";

export function ComponentsPage() {
  return (
    <div className={styles.page}>
      <header className={styles.intro}>
        <h1 className={styles.title}>Components</h1>
        <p className={styles.lead}>
          The design tokens and components of the Sarwa take-home, in their main states.
        </p>
      </header>

      <ColourSection />
      <TypeSection />
      <ShapeSection />
      <MotionSection />
      <SegmentedControlSection />
      <ButtonSection />
      <IconButtonSection />
      <StarButtonSection />
      <NavigationSection />
      <SparklineSection />
      <SearchFieldSection />
      <SwitchSection />
      <RadioGroupSection />
      <PopoverSection />
      <TipSection />
      <VisuallyHiddenSection />
      <SkeletonSection />
      <ToastSection />
      <StockLogoSection />
      <FlashingPriceSection />
      <ChangeTextSection />
      <MarketStatusSection />
      <ConnectionStatusSection />
      <DemoPanelSection />
      <StockListSection />
    </div>
  );
}
