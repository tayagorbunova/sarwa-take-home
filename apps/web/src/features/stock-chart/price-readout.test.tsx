import type { Quote } from "@sarwa-take-home/contracts";
import { expect, test } from "vitest";
import { page } from "vitest/browser";
import { render } from "vitest-browser-react";
import { PriceReadout, type PriceReadoutProps } from "./price-readout.tsx";

const FRIDAY_AFTERNOON = Date.UTC(2026, 11, 18, 19, 5);

const FRIDAY_EVENING = Date.UTC(2026, 11, 18, 22, 0);

const SATURDAY = Date.UTC(2026, 11, 19, 15, 0);

const MONDAY_PRE_MARKET = Date.UTC(2026, 11, 21, 12, 0);

const TUESDAY_9_PM_IN_NEW_YORK = Date.UTC(2026, 11, 23, 2, 0);

const FRIDAY_OPEN: Quote = {
  symbol: "AAPL",
  price: "337.76",
  time: FRIDAY_AFTERNOON,
  session: "regular",
  regularSession: {
    date: "2026-12-18",
    open: "331.72",
    high: "338.80",
    low: "326.33",
    close: null,
    previousClose: "328.73",
    volume: 30_810_000,
  },
};

const FRIDAY_CLOSED: Quote = {
  ...FRIDAY_OPEN,
  price: "338.36",
  time: FRIDAY_EVENING,
  session: "after-hours",
  regularSession: { ...FRIDAY_OPEN.regularSession, close: "337.76" },
};

function readout(props: Partial<PriceReadoutProps>) {
  return render(
    <PriceReadout
      quote={FRIDAY_OPEN}
      period="1D"
      baseline={{ kind: "ready", price: "328.73" }}
      pointed={undefined}
      now={FRIDAY_AFTERNOON}
      isFrozen={false}
      {...props}
    />,
  );
}

test("during regular hours, 1D shows the price and its change since the previous close as Today", async () => {
  await readout({});

  await expect.element(page.getByText("$337.76")).toBeVisible();
  await expect.element(page.getByText("+$9.03 (+2.75%) Today")).toBeVisible();
});

test("after the close, 1D shows the day's change and, below it, the after-hours change since the close", async () => {
  await readout({ quote: FRIDAY_CLOSED, now: FRIDAY_EVENING });

  await expect.element(page.getByText("$338.36")).toBeVisible();
  await expect.element(page.getByText("+$9.03 (+2.75%) Today")).toBeVisible();
  await expect.element(page.getByText("+$0.60 (+0.18%) After hours")).toBeVisible();
});

test("right after the close, before any after-hours trade, the second line shows no move yet as After hours", async () => {
  await readout({
    quote: { ...FRIDAY_CLOSED, price: "337.76", session: "regular" },
    now: FRIDAY_EVENING,
  });

  await expect.element(page.getByText("+$9.03 (+2.75%) Today")).toBeVisible();
  await expect.element(page.getByText("$0.00 (0.00%) After hours")).toBeVisible();
});

test("on a weekend, the first line names the day of the last close instead of Today", async () => {
  await readout({ quote: FRIDAY_CLOSED, now: SATURDAY });

  await expect.element(page.getByText("+$9.03 (+2.75%) Friday")).toBeVisible();
  await expect.element(page.getByText("+$0.60 (+0.18%) After hours")).toBeVisible();
});

test("in pre-market, the second line shows the move since the last close", async () => {
  await readout({
    quote: { ...FRIDAY_CLOSED, price: "335.00", time: MONDAY_PRE_MARKET, session: "pre-market" },
    baseline: { kind: "ready", price: "337.76" },
    now: MONDAY_PRE_MARKET,
  });

  await expect.element(page.getByText("+$9.03 (+2.75%) Friday")).toBeVisible();
  await expect.element(page.getByText("-$2.76 (-0.82%) Pre-market")).toBeVisible();
});

test("overnight, a close from earlier that evening in New York is still Today, though it's already tomorrow in UTC", async () => {
  await readout({
    quote: {
      ...FRIDAY_CLOSED,
      time: TUESDAY_9_PM_IN_NEW_YORK,
      session: "overnight",
      regularSession: { ...FRIDAY_CLOSED.regularSession, date: "2026-12-22" },
    },
    baseline: { kind: "ready", price: "337.76" },
    now: TUESDAY_9_PM_IN_NEW_YORK,
  });

  await expect.element(page.getByText("+$9.03 (+2.75%) Today")).toBeVisible();
  await expect.element(page.getByText("+$0.60 (+0.18%) Overnight")).toBeVisible();
});

test("on longer periods, one line shows the change over the whole period and names it", async () => {
  await readout({
    quote: FRIDAY_CLOSED,
    period: "1Y",
    baseline: { kind: "ready", price: "250.00" },
    now: SATURDAY,
  });

  await expect.element(page.getByText("+$88.36 (+35.34%) Past year")).toBeVisible();
  await expect.element(page.getByText(/After hours/)).not.toBeInTheDocument();
});

test("pointing at the chart shows that point's price and its change, naming an extended-hours session", async () => {
  await readout({
    quote: { ...FRIDAY_CLOSED, price: "335.00", time: MONDAY_PRE_MARKET, session: "pre-market" },
    baseline: { kind: "ready", price: "337.76" },
    pointed: { price: "336.50", from: "337.76", session: "pre-market" },
    now: MONDAY_PRE_MARKET,
  });

  await expect.element(page.getByText("$336.50")).toBeVisible();
  await expect.element(page.getByText("-$1.26 (-0.37%) Pre-market")).toBeVisible();
  await expect.element(page.getByText("$335.00")).not.toBeInTheDocument();
  await expect.element(page.getByText(/Friday/)).not.toBeInTheDocument();
});

test("pointing at a regular-hours point shows its change with no session name", async () => {
  await readout({ pointed: { price: "333.00", from: "328.73", session: "regular" } });

  await expect.element(page.getByText("$333.00")).toBeVisible();
  await expect.element(page.getByText("+$4.27 (+1.30%)", { exact: true })).toBeVisible();
});

test("while the period's history loads, the price shows and the change is marked busy", async () => {
  const screen = await readout({ period: "1M", baseline: { kind: "loading" } });

  await expect.element(page.getByText("$337.76")).toBeVisible();
  expect(screen.container.querySelector("[aria-busy='true']")).not.toBeNull();
  await expect.element(page.getByText(/Past month/)).not.toBeInTheDocument();
});

test("a period whose history failed shows no change, rather than a placeholder that never ends", async () => {
  const screen = await readout({ period: "1M", baseline: { kind: "unavailable" } });

  await expect.element(page.getByText("$337.76")).toBeVisible();
  expect(screen.container.querySelector("[aria-busy='true']")).toBeNull();
  await expect.element(page.getByText(/Past month/)).not.toBeInTheDocument();
});

test("before the quote arrives, the readout is marked busy and shows no price", async () => {
  const screen = await readout({ quote: undefined });

  expect(screen.container.querySelector("[aria-busy='true']")).not.toBeNull();
  await expect.element(page.getByText(/\$/)).not.toBeInTheDocument();
});
