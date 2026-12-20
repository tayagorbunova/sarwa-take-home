import {
  clockTime,
  NEW_YORK,
  sharesNewYorkClock,
  stateText,
  timeLeftText,
  type Zone,
  type ZoneLabel,
  zoneName,
} from "./clock-format.ts";
import styles from "./clocks.module.css";
import type { MarketStatus } from "./market-clock.ts";

type ClocksProps = {
  status: MarketStatus;
  now: number;
  zone: Zone;
  zoneLabel: ZoneLabel;
  showsTimeLeft: boolean;
};

type ClockFaceProps = {
  label: string;
  zone: Zone;
  now: number;
};

function ClockFace({ label, zone, now }: ClockFaceProps) {
  return (
    <div className={styles.face}>
      <dt>{label}</dt>
      <dd>
        <time dateTime={new Date(now).toISOString()}>{clockTime(zone, now)}</time>
      </dd>
    </div>
  );
}

const UNAVAILABLE = "Market status unavailable";

export function Clocks({ status, now, zone, zoneLabel, showsTimeLeft }: ClocksProps) {
  const isLoading = status.kind === "loading";
  const state = status.kind === "known" ? stateText(status.moment) : "";
  const shownState = status.kind === "unavailable" ? UNAVAILABLE : state;
  const left = status.kind === "known" ? timeLeftText(status.moment, now) : "";
  const showsYours = !sharesNewYorkClock(zone, now);

  return (
    <section className={styles.clocks} aria-label="Market status">
      <div className={styles.status} aria-busy={isLoading}>
        <p role="status" className={styles.state} data-status={status.kind}>
          {shownState}
        </p>
        {showsTimeLeft && status.kind !== "unavailable" && <p className={styles.left}>{left}</p>}
      </div>
      <dl className={styles.faces}>
        <ClockFace label="New York" zone={NEW_YORK} now={now} />
        {showsYours && <ClockFace label={zoneName(zone, now, zoneLabel)} zone={zone} now={now} />}
      </dl>
    </section>
  );
}
