import { useId, useRef } from "react";
import { m } from "@/paraglide/messages.js";
import { useAnnouncement } from "@/shared/use-announcement.ts";
import { useRefocusAfterFailure } from "@/shared/use-refocus-after-failure.ts";
import { Button } from "@/ui/button/button.tsx";
import { Skeleton } from "@/ui/skeleton/skeleton.tsx";
import { VisuallyHidden } from "@/ui/visually-hidden/visually-hidden.tsx";
import {
  closeNote,
  KEY_NUMBER_LABELS,
  KEY_NUMBERS,
  type KeyNumberName,
  type KeyNumbers,
  keyNumberValue,
} from "./key-numbers.ts";
import styles from "./key-statistics.module.css";

export type KeyStatisticsStatus =
  { kind: "loading" } | { kind: "failed" } | { kind: "ready"; numbers: KeyNumbers };

type KeyStatisticsProps = {
  status: KeyStatisticsStatus;
  now: number;
  onRetry: () => void;
};

type RowsProps = {
  status: Exclude<KeyStatisticsStatus, { kind: "failed" }>;
};

const PLACEHOLDER_WIDTHS: Readonly<Record<KeyNumberName, `${number}rem`>> = {
  open: "4.5rem",
  previousClose: "4.5rem",
  dayRange: "8rem",
  yearRange: "8rem",
  volume: "4.5rem",
};

type ValueProps = RowsProps & {
  name: KeyNumberName;
};

type BodyProps = {
  status: KeyStatisticsStatus;
  onRetry: () => void;
  onFailureFocus: () => void;
};

function Value({ name, status }: ValueProps) {
  if (status.kind === "loading") {
    return <Skeleton width={PLACEHOLDER_WIDTHS[name]} />;
  }

  return keyNumberValue(name, status.numbers);
}

function Rows({ status }: RowsProps) {
  return (
    <dl className={styles.rows} aria-busy={status.kind === "loading"}>
      {KEY_NUMBERS.map((name) => (
        <div key={name} className={styles.row}>
          <dt className={styles.label}>{KEY_NUMBER_LABELS[name]()}</dt>
          <dd className={styles.value}>
            <Value name={name} status={status} />
          </dd>
        </div>
      ))}
    </dl>
  );
}

function Body({ status, onRetry, onFailureFocus }: BodyProps) {
  if (status.kind !== "failed") {
    return <Rows status={status} />;
  }

  return (
    <div className={styles.failed} onFocus={onFailureFocus}>
      <p className={styles.message}>{m.key_statistics_failed()}</p>
      <Button onClick={onRetry}>{m.try_again()}</Button>
    </div>
  );
}

export function KeyStatistics({ status, now, onRetry }: KeyStatisticsProps) {
  const headingId = useId();
  const headingRef = useRef<HTMLHeadingElement>(null);
  const isFailed = status.kind === "failed";
  const announcement = useAnnouncement(isFailed ? m.key_statistics_failed() : "");
  const rememberFailureFocus = useRefocusAfterFailure(headingRef, isFailed);
  const note = status.kind === "ready" ? closeNote(status.numbers.session, now) : undefined;

  function retry() {
    headingRef.current?.focus();
    onRetry();
  }

  return (
    <section className={styles.statistics} aria-labelledby={headingId}>
      <div className={styles.header}>
        <h2 id={headingId} ref={headingRef} tabIndex={-1} className={styles.heading}>
          {m.key_statistics_title()}
        </h2>
        {note !== undefined && <p className={styles.note}>{note}</p>}
      </div>
      <VisuallyHidden>
        <span role="status">{announcement}</span>
      </VisuallyHidden>
      <Body status={status} onRetry={retry} onFailureFocus={rememberFailureFocus} />
    </section>
  );
}
