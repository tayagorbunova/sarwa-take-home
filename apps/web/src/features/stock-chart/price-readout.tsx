import type { Period, Quote } from "@sarwa-take-home/contracts";
import { ChangeText } from "@/market/change-text/change-text.tsx";
import { FlashingPrice } from "@/market/flashing-price/flashing-price.tsx";
import { formatPrice, parsePrice } from "@/market/price.ts";
import { Skeleton } from "@/ui/skeleton/skeleton.tsx";
import {
  type ChangeLine,
  type ChangeLines,
  dayLines,
  type PointedPrice,
  periodLines,
  pointedLines,
} from "./change-lines.ts";
import styles from "./price-readout.module.css";

type Baseline = { kind: "loading" } | { kind: "unavailable" } | { kind: "ready"; price: string };

export type PriceReadoutProps = {
  quote: Quote | undefined;
  period: Period;
  baseline: Baseline;
  pointed: PointedPrice | undefined;
  now: number;
  isFrozen: boolean;
};

type ShownChanges = Exclude<Baseline, { kind: "ready" }> | { kind: "ready"; lines: ChangeLines };

type Shown =
  { kind: "loading" } | { kind: "live" | "pointed"; price: string; changes: ShownChanges };

type PriceProps = {
  shown: Shown;
  isFrozen: boolean;
};

type ChangesProps = {
  changes: ShownChanges;
  isFrozen: boolean;
};

type LineProps = {
  line: ChangeLine;
  isFrozen: boolean;
  className?: string;
};

const PRICE_PLACEHOLDER = "8rem";

const CHANGE_PLACEHOLDER = "9rem";

function liveChanges(quote: Quote, { period, baseline, now }: PriceReadoutProps): ShownChanges {
  if (period === "1D") {
    return { kind: "ready", lines: dayLines(quote, now) };
  }

  if (baseline.kind !== "ready") {
    return baseline;
  }

  return { kind: "ready", lines: periodLines(period, baseline.price, quote) };
}

function shownOf(props: PriceReadoutProps): Shown {
  const { quote, baseline, pointed } = props;

  if (quote === undefined) {
    return { kind: "loading" };
  }

  if (pointed !== undefined && baseline.kind === "ready") {
    return {
      kind: "pointed",
      price: pointed.price,
      changes: { kind: "ready", lines: pointedLines(baseline.price, pointed) },
    };
  }

  return { kind: "live", price: quote.price, changes: liveChanges(quote, props) };
}

function Price({ shown, isFrozen }: PriceProps) {
  if (shown.kind === "loading") {
    return <Skeleton width={PRICE_PLACEHOLDER} />;
  }

  const price = parsePrice(shown.price);

  if (shown.kind === "pointed") {
    return (
      <span className={styles.pointedPrice} data-frozen={isFrozen}>
        {formatPrice(price)}
      </span>
    );
  }

  return <FlashingPrice price={price} isFrozen={isFrozen} caretSide="end" />;
}

function Line({ line, isFrozen, className }: LineProps) {
  return (
    <p className={className}>
      <ChangeText change={line.change} format="amount and percent" isFrozen={isFrozen} />
      {line.label && (
        <>
          {" "}
          <span className={styles.label}>{line.label}</span>
        </>
      )}
    </p>
  );
}

function Changes({ changes, isFrozen }: ChangesProps) {
  if (changes.kind === "loading") {
    return <Skeleton width={CHANGE_PLACEHOLDER} />;
  }

  if (changes.kind === "unavailable") {
    return null;
  }

  return (
    <>
      <Line line={changes.lines.main} isFrozen={isFrozen} />
      {changes.lines.extended && (
        <Line line={changes.lines.extended} isFrozen={isFrozen} className={styles.extended} />
      )}
    </>
  );
}

export function PriceReadout(props: PriceReadoutProps) {
  const shown = shownOf(props);
  const changes: ShownChanges = shown.kind === "loading" ? { kind: "loading" } : shown.changes;

  return (
    <div className={styles.readout} aria-busy={changes.kind === "loading"}>
      <p className={styles.price}>
        <Price shown={shown} isFrozen={props.isFrozen} />
      </p>
      <div className={styles.changes}>
        <Changes changes={changes} isFrozen={props.isFrozen} />
      </div>
    </div>
  );
}
