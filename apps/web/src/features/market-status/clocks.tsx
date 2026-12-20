import type { MarketStatus } from "@sarwa-take-home/contracts";
import { m } from "@/paraglide/messages.js";
import { Skeleton } from "@/ui/skeleton/skeleton.tsx";
import {
  clockTime,
  NEW_YORK,
  sharesNewYorkClock,
  stateText,
  timeLeftText,
} from "./clock-format.ts";
import styles from "./clocks.module.css";

type ClocksProps = {
  status: MarketStatus | undefined;
  now: number;
  timeZone?: string;
};

type StatusProps = Pick<ClocksProps, "status" | "now">;

type ClockFaceProps = {
  label: string;
  timeZone: string | undefined;
  now: number;
};

function Status({ status, now }: StatusProps) {
  const text =
    status !== undefined && now < status.changesAt
      ? { state: stateText(status), left: timeLeftText(status, now) }
      : undefined;

  return (
    <div className={styles.status} aria-busy={text === undefined}>
      <p role="status" className={styles.state}>
        {text?.state ?? <Skeleton width="7rem" />}
      </p>
      <p className={styles.left}>{text?.left ?? <Skeleton width="9rem" />}</p>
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

export function Clocks({ status, now, timeZone }: ClocksProps) {
  return (
    <section className={styles.clocks} aria-label={m.market_status_label()}>
      <Status status={status} now={now} />
      <dl className={styles.faces}>
        <ClockFace label={m.market_clock_new_york()} timeZone={NEW_YORK} now={now} />
        {!sharesNewYorkClock(timeZone, now) && (
          <ClockFace label={m.market_clock_your_time()} timeZone={timeZone} now={now} />
        )}
      </dl>
    </section>
  );
}
