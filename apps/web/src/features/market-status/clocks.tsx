import type { MarketStatus } from "@sarwa-take-home/contracts";
import { clockTime, NEW_YORK, sharesNewYorkClock } from "@/market/clock-time.ts";
import { stateText } from "@/market/state-text.ts";
import { m } from "@/paraglide/messages.js";
import { Skeleton } from "@/ui/skeleton/skeleton.tsx";
import { timeLeftText } from "./clock-format.ts";
import styles from "./clocks.module.css";

type ClocksProps = {
  status: MarketStatus | undefined;
  now: number;
  timeZone?: string;
  missing?: "loading" | "unavailable";
};

type StatusProps = Required<Pick<ClocksProps, "status" | "now" | "missing">>;

type MissingStateProps = Pick<StatusProps, "missing">;

type ClockFaceProps = {
  label: string;
  timeZone: string | undefined;
  now: number;
};

function MissingState({ missing }: MissingStateProps) {
  if (missing === "unavailable") {
    return m.market_status_unavailable();
  }

  return <Skeleton width="7rem" />;
}

function Status({ status, now, missing }: StatusProps) {
  const text =
    status !== undefined && now < status.changesAt
      ? { state: stateText(status), left: timeLeftText(status, now) }
      : undefined;
  const isUnavailable = text === undefined && missing === "unavailable";

  return (
    <div className={styles.status} aria-busy={text === undefined && !isUnavailable}>
      <p role="status" className={styles.state} data-unavailable={isUnavailable}>
        {text?.state ?? <MissingState missing={missing} />}
      </p>
      {!isUnavailable && <p className={styles.left}>{text?.left ?? <Skeleton width="9rem" />}</p>}
    </div>
  );
}

function ClockFace({ label, timeZone, now }: ClockFaceProps) {
  return (
    <div className={styles.face}>
      <dt>{label}</dt>
      <dd>
        <time dateTime={new Date(now).toISOString()}>{clockTime(timeZone, now)}</time>
      </dd>
    </div>
  );
}

export function Clocks({ status, now, timeZone, missing = "loading" }: ClocksProps) {
  return (
    <section className={styles.clocks} aria-label={m.market_status_label()}>
      <Status status={status} now={now} missing={missing} />
      <dl className={styles.faces}>
        <ClockFace label={m.market_clock_new_york()} timeZone={NEW_YORK} now={now} />
        {!sharesNewYorkClock(timeZone, now) && (
          <ClockFace label={m.market_clock_your_time()} timeZone={timeZone} now={now} />
        )}
      </dl>
    </section>
  );
}
