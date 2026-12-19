import { useId, useRef } from "react";
import type { KeyNumbers } from "@/routes/lab/-mock/mock-history.ts";
import { TextButton } from "@/routes/lab/-stock-page/text-button.tsx";
import hidden from "@/routes/lab/-stock-page/visually-hidden.module.css";
import {
  asOfClose,
  KEY_NUMBER_LABELS,
  KEY_NUMBERS,
  keyNumberValue,
  type VolumeFormat,
} from "./key-number-format.ts";
import styles from "./key-statistics.module.css";

const FAILURE_MESSAGE = "Couldn’t load key statistics";

export const ROW_COLUMNS = ["one", "two"] as const;

export const ROW_LINES = ["hairline", "none"] as const;

export type KeyStatisticsLook = {
  columns: (typeof ROW_COLUMNS)[number];
  lines: (typeof ROW_LINES)[number];
  volumeFormat: VolumeFormat;
};

export type KeyStatisticsStatus =
  { kind: "loading" } | { kind: "failed" } | { kind: "ready"; numbers: KeyNumbers };

type ListStatus = Exclude<KeyStatisticsStatus, { kind: "failed" }>;

type KeyStatisticsProps = {
  status: KeyStatisticsStatus;
  clock: number;
  look: KeyStatisticsLook;
  onRetry?: () => void;
};

type RowsProps = {
  status: ListStatus;
  look: KeyStatisticsLook;
};

function closeNote(status: KeyStatisticsStatus, clock: number) {
  if (status.kind !== "ready" || status.numbers.session.state === "open") {
    return undefined;
  }

  return asOfClose(status.numbers.session.closeTime, clock);
}

function Rows({ status, look }: RowsProps) {
  const rows = KEY_NUMBERS.map((name) => ({
    name,
    value: status.kind === "ready" ? keyNumberValue(name, status.numbers, look.volumeFormat) : "",
  }));

  return (
    <dl
      className={styles.rows}
      data-columns={look.columns}
      data-lines={look.lines}
      aria-busy={status.kind === "loading"}
    >
      {rows.map((row) => (
        <div key={row.name} className={styles.row} data-number={row.name}>
          <dt>{KEY_NUMBER_LABELS[row.name]}</dt>
          <dd>{row.value}</dd>
        </div>
      ))}
    </dl>
  );
}

export function KeyStatistics({ status, clock, look, onRetry }: KeyStatisticsProps) {
  const headingId = useId();
  const headingRef = useRef<HTMLHeadingElement>(null);
  const note = closeNote(status, clock);
  const isFailed = status.kind === "failed";
  const failureClass = isFailed ? styles.failure : hidden.visuallyHidden;

  function handleRetry() {
    headingRef.current?.focus();
    onRetry?.();
  }

  return (
    <section className={styles.statistics} aria-labelledby={headingId}>
      <div className={styles.header}>
        <h2 id={headingId} ref={headingRef} tabIndex={-1} className={styles.heading}>
          Key statistics
        </h2>
        {note && <p className={styles.note}>{note}</p>}
      </div>
      <div className={styles.body} data-status={status.kind}>
        <p role="status" className={failureClass}>
          {isFailed && FAILURE_MESSAGE}
        </p>
        {isFailed && <TextButton onClick={handleRetry}>Try again</TextButton>}
        {status.kind !== "failed" && <Rows status={status} look={look} />}
      </div>
    </section>
  );
}
