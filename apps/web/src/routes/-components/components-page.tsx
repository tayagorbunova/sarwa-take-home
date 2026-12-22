import type { ComponentType, ReactNode } from "react";
import { DirectionProvider } from "@/ui/direction-provider/direction-provider.ts";
import { BackLinkExamples } from "./back-link-examples.tsx";
import { ButtonExamples } from "./button-examples.tsx";
import { ChoiceListExamples } from "./choice-list-examples.tsx";
import { ChangeTextExamples } from "./change-text-examples.tsx";
import styles from "./components-page.module.css";
import { FlashingPriceExamples } from "./flashing-price-examples.tsx";
import { GalleryEntry, GalleryGroup, GalleryNote } from "./gallery.tsx";
import { IconButtonExamples } from "./icon-button-examples.tsx";
import { NavigationExamples } from "./navigation-examples.tsx";
import { PopoverExamples } from "./popover-examples.tsx";
import { PriceChartExamples } from "./price-chart-examples.tsx";
import { SearchFieldExamples } from "./search-field-examples.tsx";
import { SegmentedControlExamples } from "./segmented-control-examples.tsx";
import { SheetExamples } from "./sheet-examples.tsx";
import { SkeletonExamples } from "./skeleton-examples.tsx";
import { SparklineExamples } from "./sparkline-examples.tsx";
import { StarButtonExamples } from "./star-button-examples.tsx";
import { StockLogoExamples } from "./stock-logo-examples.tsx";
import { SwitchExamples } from "./switch-examples.tsx";
import { TipExamples } from "./tip-examples.tsx";
import { ToastExamples } from "./toast-examples.tsx";
import { TooltipExamples } from "./tooltip-examples.tsx";

type Entry = { name: string } & ({ Examples: ComponentType } | { description: string });

type EntryContentProps = {
  entry: Entry;
};

type Group = {
  name: string;
  description: ReactNode;
  entries: readonly Entry[];
};

const GROUPS: readonly Group[] = [
  {
    name: "UI",
    description: (
      <>
        Reusable parts that know nothing about stocks, in <code>ui/</code>.
      </>
    ),
    entries: [
      { name: "Back link", Examples: BackLinkExamples },
      { name: "Button", Examples: ButtonExamples },
      { name: "Choice list", Examples: ChoiceListExamples },
      {
        name: "Direction provider",
        description:
          "Tells the components inside it whether text runs left to right or right to left, so popovers open on the right side and mirror with the page in Arabic.",
      },
      { name: "Icon button", Examples: IconButtonExamples },
      { name: "Navigation", Examples: NavigationExamples },
      { name: "Popover", Examples: PopoverExamples },
      { name: "Price chart", Examples: PriceChartExamples },
      { name: "Search field", Examples: SearchFieldExamples },
      { name: "Segmented control", Examples: SegmentedControlExamples },
      { name: "Sheet", Examples: SheetExamples },
      { name: "Skeleton", Examples: SkeletonExamples },
      { name: "Sparkline", Examples: SparklineExamples },
      { name: "Star button", Examples: StarButtonExamples },
      { name: "Switch", Examples: SwitchExamples },
      { name: "Tip", Examples: TipExamples },
      { name: "Toast", Examples: ToastExamples },
      { name: "Tooltip", Examples: TooltipExamples },
      {
        name: "Visually hidden",
        description:
          "Hides text from the screen but keeps it for screen readers, such as the name of a button that shows only an icon.",
      },
    ],
  },
  {
    name: "Market",
    description: (
      <>
        Reusable parts that show stocks and prices, in <code>market/</code>.
      </>
    ),
    entries: [
      { name: "Change", Examples: ChangeTextExamples },
      { name: "Flashing price", Examples: FlashingPriceExamples },
      { name: "Stock logo", Examples: StockLogoExamples },
    ],
  },
];

function EntryContent({ entry }: EntryContentProps) {
  if ("description" in entry) {
    return <GalleryNote>{entry.description}</GalleryNote>;
  }

  return <entry.Examples />;
}

export function ComponentsPage() {
  return (
    <DirectionProvider direction="ltr">
      <div lang="en" dir="ltr" className={styles.page}>
        <header className={styles.intro}>
          <h1 className={styles.title}>Components</h1>
          <p className={styles.lead}>
            Every component the app is built from, in its important states, grouped by the folder it
            lives in. A real project would use Storybook, but here that would mean a separate app
            with its own setup, build and dependencies, so a page that shows each component is
            enough.
          </p>
        </header>

        {GROUPS.map((group) => (
          <GalleryGroup key={group.name} name={group.name} description={group.description}>
            {group.entries.map((entry) => (
              <GalleryEntry key={entry.name} name={entry.name}>
                <EntryContent entry={entry} />
              </GalleryEntry>
            ))}
          </GalleryGroup>
        ))}
      </div>
    </DirectionProvider>
  );
}
