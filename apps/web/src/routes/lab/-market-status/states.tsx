import { useEffect, useState } from "react";
import { DAY, HOUR, mockPriceAt } from "@/routes/lab/-mock/mock-history.ts";
import { mockQuote } from "@/routes/lab/-mock/mock-market.ts";
import type { MockStock } from "@/routes/lab/-mock/stocks.ts";
import { APPROVED_LOOK, StockTop } from "@/routes/lab/-stock-page/stock-top.tsx";
import { PhoneFrame, Specimen } from "@/routes/lab/-switcher/specimen.tsx";
import type { Zone, ZoneLabel } from "./clock-format.ts";
import { Clocks } from "./clocks.tsx";
import {
  type MarketMoment,
  marketMoment,
  type MarketStatus,
  MOMENT_CLOCKS,
  MOMENTS,
  type MomentName,
  newYorkClock,
} from "./market-clock.ts";
import styles from "./market-status-lab.module.css";

export const STATUS_PLACES = ["top", "under price", "end"] as const;

export type StatusPlace = (typeof STATUS_PLACES)[number];

export type ClocksLook = {
  zone: Zone;
  zoneLabel: ZoneLabel;
  showsTimeLeft: boolean;
};

type StateProps = {
  look: ClocksLook;
};

type StockPageStateProps = StateProps & {
  moment: MomentName;
  place: StatusPlace;
};

type StockPageProps = StateProps & {
  now: number;
  place: StatusPlace;
};

type KnownClocksProps = StateProps & {
  now: number;
};

type LiveClocksProps = StateProps & {
  start: number;
  missing?: "loading" | "unavailable";
};

type StressCase = {
  label: string;
  now: number;
  moment: MarketMoment;
  zone: Zone;
  zoneLabel: ZoneLabel;
};

type StressClocksProps = {
  stressCase: StressCase;
};

const TICK_MS = 1000;

const LOADING_MS = 2000;

const APPLE: MockStock = { symbol: "AAPL", name: "Apple", price: 337.76, previousClose: 328.73 };

const FRIDAY_AFTERNOON = MOMENT_CLOCKS["regular hours"];

const MOMENT_LABELS: Record<MomentName, string> = {
  overnight: "Overnight, Friday 1:30 AM ET",
  "pre-market": "Pre-market, Friday 7:30 AM ET",
  "regular hours": "Regular hours, Friday 2:05 PM ET",
  "after hours": "After hours, Friday 6:30 PM ET",
  weekend: "Weekend, Saturday 11:00 AM ET",
  "Sunday evening": "Five minutes before the week opens, Sunday 7:55 PM ET",
  "Christmas Eve morning": "Early close day, Thursday, December 24, 11:00 AM ET",
  "Christmas Eve afternoon": "After hours on an early close day, Thursday 3:00 PM ET",
  "Christmas Eve evening": "No overnight session before Christmas, Thursday 6:00 PM ET",
  "Christmas Day": "Christmas Day, Friday, December 25, 11:00 AM ET",
};

const VIEWERS: readonly { label: string; zone: Zone }[] = [
  { label: "In New York, so one clock", zone: "America/New_York" },
  { label: "In Toronto, whose clock matches New York's, so one clock", zone: "America/Toronto" },
  { label: "In Dubai", zone: "Asia/Dubai" },
  { label: "In London", zone: "Europe/London" },
  { label: "In Tokyo, where it's already Saturday", zone: "Asia/Tokyo" },
  { label: "In Kolkata, half an hour off the hour", zone: "Asia/Kolkata" },
  { label: "In Kathmandu, 45 minutes off the hour", zone: "Asia/Kathmandu" },
  { label: "In St. John's, Newfoundland, an hour and a half ahead", zone: "America/St_Johns" },
  { label: "In Los Angeles, behind New York", zone: "America/Los_Angeles" },
];

const LIVE_STARTS: readonly { label: string; start: number }[] = [
  { label: "Regular hours end in 10 seconds", start: newYorkClock(18, 15, 59, 50) },
  { label: "The week opens in 10 seconds", start: newYorkClock(20, 19, 59, 50) },
  {
    label: "Christmas Eve: regular hours end early in 10 seconds",
    start: newYorkClock(24, 12, 59, 50),
  },
];

const WIDEST_CLOCK = newYorkClock(18, 11, 58);

const STRESS_CASES: readonly StressCase[] = [
  {
    label: "Longest holiday name, closed for nearly four days",
    now: FRIDAY_AFTERNOON,
    moment: {
      state: "closed",
      until: FRIDAY_AFTERNOON + 3 * DAY + 23 * HOUR,
      holiday: "Juneteenth National Independence Day",
    },
    zone: "Asia/Dubai",
    zoneLabel: "your time",
  },
  {
    label: "A holiday name with a comma",
    now: FRIDAY_AFTERNOON,
    moment: {
      state: "closed",
      until: FRIDAY_AFTERNOON + 2 * DAY + 5 * HOUR,
      holiday: "Martin Luther King, Jr. Day",
    },
    zone: "Asia/Dubai",
    zoneLabel: "your time",
  },
  {
    label: "Widest clocks and the longest GMT offset",
    now: WIDEST_CLOCK,
    moment: marketMoment(WIDEST_CLOCK),
    zone: "Asia/Kathmandu",
    zoneLabel: "GMT offset",
  },
  {
    label: "Hours and minutes left on an early close",
    now: newYorkClock(24, 9, 31),
    moment: marketMoment(newYorkClock(24, 9, 31)),
    zone: "Asia/Dubai",
    zoneLabel: "your time",
  },
];

function useLabClock(start: number) {
  const [now, setNow] = useState(start);

  useEffect(() => {
    const startedAt = Date.now();
    const timer = setInterval(() => setNow(start + Date.now() - startedAt), TICK_MS);

    return () => clearInterval(timer);
  }, [start]);

  return now;
}

function KnownClocks({ look, now }: KnownClocksProps) {
  return (
    <Clocks
      status={{ kind: "known", moment: marketMoment(now) }}
      now={now}
      zone={look.zone}
      zoneLabel={look.zoneLabel}
      showsTimeLeft={look.showsTimeLeft}
    />
  );
}

export function LiveClocks({ look, start, missing }: LiveClocksProps) {
  const now = useLabClock(start);
  const status: MarketStatus = missing
    ? { kind: missing }
    : { kind: "known", moment: marketMoment(now) };

  return (
    <Clocks
      status={status}
      now={now}
      zone={look.zone}
      zoneLabel={look.zoneLabel}
      showsTimeLeft={look.showsTimeLeft}
    />
  );
}

function LoadingClocks({ look }: StateProps) {
  return (
    <Clocks
      status={{ kind: "loading" }}
      now={FRIDAY_AFTERNOON}
      zone={look.zone}
      zoneLabel={look.zoneLabel}
      showsTimeLeft={look.showsTimeLeft}
    />
  );
}

function ArrivingClocks({ look }: StateProps) {
  const [isLoaded, setIsLoaded] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setIsLoaded(true), LOADING_MS);

    return () => clearTimeout(timer);
  }, []);

  const status: MarketStatus = isLoaded
    ? { kind: "known", moment: marketMoment(FRIDAY_AFTERNOON) }
    : { kind: "loading" };

  return (
    <Clocks
      status={status}
      now={FRIDAY_AFTERNOON}
      zone={look.zone}
      zoneLabel={look.zoneLabel}
      showsTimeLeft={look.showsTimeLeft}
    />
  );
}

function StressClocks({ stressCase }: StressClocksProps) {
  return (
    <Clocks
      status={{ kind: "known", moment: stressCase.moment }}
      now={stressCase.now}
      zone={stressCase.zone}
      zoneLabel={stressCase.zoneLabel}
      showsTimeLeft
    />
  );
}

function StockPage({ look, now, place }: StockPageProps) {
  const status = <KnownClocks look={look} now={now} />;
  const quote = { ...mockQuote(APPLE), price: mockPriceAt(APPLE, now) };
  const statusUnderPrice = place === "under price" ? status : undefined;

  return (
    <div className={styles.stockPage} data-place={place}>
      {place === "top" && status}
      <StockTop
        look={APPROVED_LOOK}
        stock={APPLE}
        quote={quote}
        clock={now}
        historyStatus="ready"
        status={statusUnderPrice}
      />
      {place === "end" && status}
    </div>
  );
}

export function StockPageState({ look, moment, place }: StockPageStateProps) {
  return (
    <main className={styles.page}>
      <StockPage look={look} now={MOMENT_CLOCKS[moment]} place={place} />
    </main>
  );
}

export function EveryMomentState({ look }: StateProps) {
  return (
    <main className={styles.page}>
      {MOMENTS.map((name) => (
        <Specimen key={name} label={MOMENT_LABELS[name]}>
          <KnownClocks look={look} now={MOMENT_CLOCKS[name]} />
        </Specimen>
      ))}
    </main>
  );
}

export function YourTimeState({ look }: StateProps) {
  return (
    <main className={styles.page}>
      {VIEWERS.map((viewer) => (
        <Specimen key={viewer.label} label={`${viewer.label}, Friday 2:05 PM ET`}>
          <KnownClocks look={{ ...look, zone: viewer.zone }} now={FRIDAY_AFTERNOON} />
        </Specimen>
      ))}
    </main>
  );
}

export function SessionChangeState({ look }: StateProps) {
  return (
    <main className={styles.page}>
      {LIVE_STARTS.map((live) => (
        <Specimen key={live.label} label={live.label}>
          <LiveClocks look={look} start={live.start} />
        </Specimen>
      ))}
    </main>
  );
}

export function LoadingState({ look }: StateProps) {
  return (
    <main className={styles.page}>
      <Specimen label="Waiting for the market status">
        <LoadingClocks look={look} />
      </Specimen>
      <Specimen label="Arrives after 2 seconds (press R to replay)">
        <ArrivingClocks look={look} />
      </Specimen>
      <Specimen label="Waiting at 320px">
        <PhoneFrame>
          <LoadingClocks look={look} />
        </PhoneFrame>
      </Specimen>
    </main>
  );
}

export function StressState({ look }: StateProps) {
  return (
    <main className={styles.page}>
      {STRESS_CASES.map((stressCase) => (
        <Specimen key={stressCase.label} label={stressCase.label}>
          <StressClocks stressCase={stressCase} />
        </Specimen>
      ))}
      <Specimen label="All of them at 320px">
        <PhoneFrame>
          <div className={styles.stack}>
            {STRESS_CASES.map((stressCase) => (
              <StressClocks key={stressCase.label} stressCase={stressCase} />
            ))}
          </div>
        </PhoneFrame>
      </Specimen>
      <Specimen label="On the stock page at 320px">
        <PhoneFrame>
          <StockPage look={look} now={FRIDAY_AFTERNOON} place="top" />
        </PhoneFrame>
      </Specimen>
    </main>
  );
}
