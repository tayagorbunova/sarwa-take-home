import { expect, test } from "vitest";
import { render } from "vitest-browser-react";
import { Clocks } from "./clocks.tsx";

const THURSDAY_11_AM_NEW_YORK = Date.UTC(2026, 11, 17, 16);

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
