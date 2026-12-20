import { expect, test } from "vitest";
import { render } from "vitest-browser-react";
import { Clocks } from "./clocks.tsx";

const THURSDAY_11_AM_NEW_YORK = Date.UTC(2026, 11, 17, 16);

const MINUTE_MS = 60_000;

test("with 30 seconds left, the time left shows 1 min, because it rounds up and never shows 0 min", async () => {
  const screen = await render(
    <Clocks
      status={{
        state: "regular",
        time: THURSDAY_11_AM_NEW_YORK,
        changesAt: THURSDAY_11_AM_NEW_YORK + 30_000,
        isEarlyClose: false,
        holiday: null,
      }}
      now={THURSDAY_11_AM_NEW_YORK}
      timeZone="America/New_York"
    />,
  );

  await expect.element(screen.getByText("Ends in 1 min")).toBeVisible();
});

test("a day or more left drops the minutes, so 1 day, 9 hr and 30 min shows as 1 day, 9 hr", async () => {
  const screen = await render(
    <Clocks
      status={{
        state: "closed",
        time: THURSDAY_11_AM_NEW_YORK,
        changesAt: THURSDAY_11_AM_NEW_YORK + (33 * 60 + 30) * MINUTE_MS,
        isEarlyClose: false,
        holiday: null,
      }}
      now={THURSDAY_11_AM_NEW_YORK}
      timeZone="America/New_York"
    />,
  );

  await expect.element(screen.getByText("Opens in 1 day, 9 hr")).toBeVisible();
});

test("a viewer in Dubai sees a second clock, Your time, at 8:00 PM", async () => {
  const screen = await render(
    <Clocks status={undefined} now={THURSDAY_11_AM_NEW_YORK} timeZone="Asia/Dubai" />,
  );

  await expect.element(screen.getByText("Your time")).toBeVisible();
  await expect.element(screen.getByText("8:00 PM")).toBeVisible();
});

test("a viewer in Toronto sees only the New York clock, because their clock matches it", async () => {
  const screen = await render(
    <Clocks status={undefined} now={THURSDAY_11_AM_NEW_YORK} timeZone="America/Toronto" />,
  );

  await expect.element(screen.getByText("New York")).toBeVisible();
  expect(screen.getByText("Your time").query()).toBeNull();
});

test("a status whose session has ended shows as loading until the next one arrives, not a time left below zero", async () => {
  const screen = await render(
    <Clocks
      status={{
        state: "regular",
        time: THURSDAY_11_AM_NEW_YORK,
        changesAt: THURSDAY_11_AM_NEW_YORK,
        isEarlyClose: false,
        holiday: null,
      }}
      now={THURSDAY_11_AM_NEW_YORK + 65_000}
      timeZone="America/New_York"
    />,
  );

  expect(screen.getByRole("status").element().textContent).toBe("");
  expect(screen.getByText(/Ends in/).query()).toBeNull();
});

test("a status whose session ended while the connection is down says Market status unavailable, since the next one can't arrive", async () => {
  const screen = await render(
    <Clocks
      status={{
        state: "regular",
        time: THURSDAY_11_AM_NEW_YORK,
        changesAt: THURSDAY_11_AM_NEW_YORK,
        isEarlyClose: false,
        holiday: null,
      }}
      now={THURSDAY_11_AM_NEW_YORK + 65_000}
      timeZone="America/New_York"
      missing="unavailable"
    />,
  );

  await expect.element(screen.getByRole("status")).toHaveTextContent("Market status unavailable");
  expect(screen.getByText(/Ends in/).query()).toBeNull();
});

test("a status still in its session keeps showing while the connection is down, since its end time is already known", async () => {
  const screen = await render(
    <Clocks
      status={{
        state: "regular",
        time: THURSDAY_11_AM_NEW_YORK,
        changesAt: THURSDAY_11_AM_NEW_YORK + 5 * 60 * MINUTE_MS,
        isEarlyClose: false,
        holiday: null,
      }}
      now={THURSDAY_11_AM_NEW_YORK}
      timeZone="America/New_York"
      missing="unavailable"
    />,
  );

  await expect.element(screen.getByRole("status")).toHaveTextContent("Market open");
  await expect.element(screen.getByText("Ends in 5 hr")).toBeVisible();
});

test("the status element stays on the page while loading, so screen readers announce the session name when it arrives", async () => {
  const screen = await render(
    <Clocks status={undefined} now={THURSDAY_11_AM_NEW_YORK} timeZone="America/New_York" />,
  );
  const region = screen.getByRole("status").element();

  await screen.rerender(
    <Clocks
      status={{
        state: "regular",
        time: THURSDAY_11_AM_NEW_YORK,
        changesAt: THURSDAY_11_AM_NEW_YORK + 5 * 60 * MINUTE_MS,
        isEarlyClose: false,
        holiday: null,
      }}
      now={THURSDAY_11_AM_NEW_YORK}
      timeZone="America/New_York"
    />,
  );

  expect(screen.getByRole("status").element()).toBe(region);
  expect(region.textContent).toBe("Market open");
});
