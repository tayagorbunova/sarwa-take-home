import type { ComponentProps } from "react";
import { LogoPlaceholder } from "@/market/stock-logo/stock-logo.tsx";
import { Skeleton } from "@/ui/skeleton/skeleton.tsx";
import styles from "./stock-list.module.css";

type Width = ComponentProps<typeof Skeleton>["width"];

const PLACEHOLDER_WIDTHS: readonly { name: Width; price: Width; change: Width }[] = [
  { name: "5rem", price: "4rem", change: "6.5rem" },
  { name: "6.5rem", price: "4.5rem", change: "6rem" },
  { name: "4rem", price: "4rem", change: "6.5rem" },
  { name: "7.5rem", price: "4.5rem", change: "7rem" },
  { name: "5.5rem", price: "4rem", change: "6rem" },
  { name: "6rem", price: "4.5rem", change: "6.5rem" },
];

export function PlaceholderRows() {
  return PLACEHOLDER_WIDTHS.map((widths, index) => (
    // oxlint-disable-next-line react/no-array-index-key -- placeholders never reorder
    <li key={index} aria-hidden className={styles.row}>
      <div className={styles.identity}>
        <LogoPlaceholder />
        <div className={styles.names}>
          <Skeleton width={widths.name} />
          <span className={styles.symbol}>
            <Skeleton width="3rem" />
          </span>
        </div>
      </div>

      <div className={styles.quote}>
        <Skeleton width={widths.price} />
        <span className={`${styles.change} ${styles.wide}`}>
          <Skeleton width={widths.change} />
        </span>
        <span className={`${styles.change} ${styles.narrow}`}>
          <Skeleton width="3.5rem" />
        </span>
      </div>
    </li>
  ));
}
