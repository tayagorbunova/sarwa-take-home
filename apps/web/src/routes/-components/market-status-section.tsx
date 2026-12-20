import type { MarketStatus } from "@sarwa-take-home/contracts";
import type { ComponentProps } from "react";
import { Clocks } from "@/features/market-status";
import { GalleryExample, GalleryExamples, GallerySection } from "./gallery-section.tsx";
import styles from "./market-status-section.module.css";

type Example = {
  caption: string;
  now: number;
  status: MarketStatus | undefined;
  timeZone: string;
  width: "list" | "narrow";
  missing?: ComponentProps<typeof Clocks>["missing"];
};

const NEW_YORK_WINTER_HOURS_BEHIND_UTC = 5;

function newYork(day: number, hour: number, minute = 0) {
  return Date.UTC(2026, 11, day, hour + NEW_YORK_WINTER_HOURS_BEHIND_UTC, minute);
}

function status(
  state: MarketStatus["state"],
  now: number,
  changesAt: number,
  extra: Partial<Pick<MarketStatus, "isEarlyClose" | "holiday">> = {},
): MarketStatus {
  return { state, time: now, changesAt, isEarlyClose: false, holiday: null, ...extra };
}

const EXAMPLES: readonly Example[] = [
  {
    caption: "Loading: the clocks show at once, the status once the server sends it",
    now: newYork(17, 11, 5),
    status: undefined,
    timeZone: "Asia/Dubai",
    width: "list",
  },
  {
    caption: "The connection is down before the status loaded",
    now: newYork(17, 11, 5),
    status: undefined,
    timeZone: "Asia/Dubai",
    width: "list",
    missing: "unavailable",
  },
  {
    caption: "The connection is down after the session ended, so the old status no longer holds",
    now: newYork(17, 16, 2),
    status: status("regular", newYork(17, 11, 5), newYork(17, 16)),
    timeZone: "Asia/Dubai",
    width: "list",
    missing: "unavailable",
  },
  {
    caption: "Overnight",
    now: newYork(17, 2),
    status: status("overnight", newYork(17, 2), newYork(17, 4)),
    timeZone: "Asia/Dubai",
    width: "list",
  },
  {
    caption: "Pre-market",
    now: newYork(17, 7, 30),
    status: status("pre-market", newYork(17, 7, 30), newYork(17, 9, 30)),
    timeZone: "Asia/Dubai",
    width: "list",
  },
  {
    caption: "Regular hours",
    now: newYork(17, 11, 5),
    status: status("regular", newYork(17, 11, 5), newYork(17, 16)),
    timeZone: "Asia/Dubai",
    width: "list",
  },
  {
    caption: "After hours",
    now: newYork(17, 17, 45),
    status: status("after-hours", newYork(17, 17, 45), newYork(17, 20)),
    timeZone: "Asia/Dubai",
    width: "list",
  },
  {
    caption: "The weekend",
    now: newYork(19, 15),
    status: status("closed", newYork(19, 15), newYork(20, 20)),
    timeZone: "Asia/Dubai",
    width: "list",
  },
  {
    caption: "Christmas Eve, when regular hours end at 1 PM",
    now: newYork(24, 11),
    status: status("regular", newYork(24, 11), newYork(24, 13), { isEarlyClose: true }),
    timeZone: "Asia/Dubai",
    width: "list",
  },
  {
    caption: "Christmas Day",
    now: newYork(25, 11),
    status: status("closed", newYork(25, 11), newYork(27, 20), { holiday: "christmas-day" }),
    timeZone: "Asia/Dubai",
    width: "list",
  },
  {
    caption: "Seen from Toronto, whose clock matches New York’s, so there’s one clock",
    now: newYork(17, 11, 5),
    status: status("regular", newYork(17, 11, 5), newYork(17, 16)),
    timeZone: "America/Toronto",
    width: "list",
  },
  {
    caption: "Stress: the longest holiday name, closed for nearly four days",
    now: newYork(18, 16),
    status: status("closed", newYork(18, 16), newYork(22, 15, 1), { holiday: "juneteenth" }),
    timeZone: "Asia/Dubai",
    width: "list",
  },
  {
    caption: "Stress: the widest clocks, 11:58 AM in New York and 11:58 PM in Bangkok",
    now: newYork(17, 11, 58),
    status: status("regular", newYork(17, 11, 58), newYork(17, 16)),
    timeZone: "Asia/Bangkok",
    width: "list",
  },
  {
    caption: "Stress: a narrow space, so the clocks wrap under the status",
    now: newYork(18, 16),
    status: status("closed", newYork(18, 16), newYork(22, 15, 1), { holiday: "juneteenth" }),
    timeZone: "Asia/Dubai",
    width: "narrow",
  },
];

export function MarketStatusSection() {
  return (
    <GallerySection
      title="Market status"
      description="The market’s session and the time left in it, beside the time in New York and in the viewer’s own time zone. The second clock is left out when the viewer’s clock already matches New York’s. While the connection is down, a status that hasn’t loaded or whose session has ended reads “Market status unavailable”. Screen readers hear the status when it changes, but not the time left or the clocks, which change every minute. Each example shows a fixed moment; in the app the clocks tick every minute."
    >
      <GalleryExamples layout="column">
        {EXAMPLES.map((example) => (
          <GalleryExample key={example.caption} caption={example.caption}>
            <div className={styles.frame} data-width={example.width}>
              <Clocks
                status={example.status}
                now={example.now}
                timeZone={example.timeZone}
                missing={example.missing}
              />
            </div>
          </GalleryExample>
        ))}
      </GalleryExamples>
    </GallerySection>
  );
}
