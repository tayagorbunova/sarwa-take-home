import type { MarketStatus } from "@sarwa-take-home/contracts";
import { clockTime, NEW_YORK, sharesNewYorkClock } from "@/market/clock-time.ts";
import { stateText } from "@/market/state-text.ts";
import { m } from "@/paraglide/messages.js";
import { useIsPhone } from "@/shared/use-is-phone.ts";
import { Skeleton } from "@/ui/skeleton/skeleton.tsx";
import { VisuallyHidden } from "@/ui/visually-hidden/visually-hidden.tsx";
import { Countdown } from "./countdown.tsx";
import { timeLeftText } from "./time-left.ts";
import styles from "./clocks.module.css";

type ClocksProps = {
  status: MarketStatus | undefined;
  now: number;
  timeZone?: string;
  missing?: "loading" | "unavailable";
};

type StatusProps = Required<Pick<ClocksProps, "status" | "now" | "missing">>;

type StateProps = Pick<StatusProps, "status" | "missing">;

type TimeLeftProps = Pick<StatusProps, "status" | "now">;

type ClockFaceProps = {
  label: string;
  timeZone: string | undefined;
  now: number;
};

function State({ status, missing }: StateProps) {
  const isPhone = useIsPhone();
  const width = isPhone ? "4.5rem" : "5.25rem";

  if (status !== undefined) {
    return stateText(status);
  }

  if (missing === "unavailable") {
    return m.market_status_unavailable();
  }

  return <Skeleton width={width} />;
}

function TimeLeft({ status, now }: TimeLeftProps) {
  const isPhone = useIsPhone();
  const width = isPhone ? "3.25rem" : "9rem";

  if (status === undefined) {
    return <Skeleton width={width} />;
  }

  if (!isPhone) {
    return timeLeftText(status, now);
  }

  return (
    <>
      <Countdown until={status.changesAt} />
      <VisuallyHidden>{timeLeftText(status, now)}</VisuallyHidden>
    </>
  );
}

function Status({ status, now, missing }: StatusProps) {
  const current = status !== undefined && now < status.changesAt ? status : undefined;
  const isUnavailable = current === undefined && missing === "unavailable";

  return (
    <div className={styles.status} aria-busy={current === undefined && !isUnavailable}>
      <p role="status" className={styles.state} data-unavailable={isUnavailable}>
        <State status={current} missing={missing} />
      </p>
      {!isUnavailable && (
        <p className={styles.left}>
          <TimeLeft status={current} now={now} />
        </p>
      )}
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
