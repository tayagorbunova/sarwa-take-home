import { afterEach, expect, test, vi } from "vitest";
import { render } from "vitest-browser-react";
import { useDemoSettings } from "@/market/demo/demo-settings.ts";
import { MarketStatus } from "./market-status.tsx";

afterEach(() => {
  vi.useRealTimers();
  useDemoSettings.setState({ clockOffset: 0 });
});

test("the clocks move on at the next whole minute", async () => {
  vi.useFakeTimers({
    toFake: ["setTimeout", "clearTimeout", "setInterval", "clearInterval", "Date"],
  });
  vi.setSystemTime(Date.UTC(2026, 11, 17, 16, 4, 30));
  const screen = await render(<MarketStatus />);

  await expect.element(screen.getByText("11:04 AM")).toBeVisible();

  await vi.advanceTimersByTimeAsync(30_000);

  await expect.element(screen.getByText("11:05 AM")).toBeVisible();
});

test("the clocks show the demo clock's time, so other hours read as that moment", async () => {
  vi.useFakeTimers({
    toFake: ["setTimeout", "clearTimeout", "setInterval", "clearInterval", "Date"],
  });
  vi.setSystemTime(Date.UTC(2026, 11, 17, 16, 4, 30));
  useDemoSettings.setState({ clockOffset: -60 * 60 * 1000 });

  const screen = await render(<MarketStatus />);

  await expect.element(screen.getByText("10:04 AM")).toBeVisible();
});

test("the clocks move as soon as the demo clock does, so a new status never shows against the old time", async () => {
  vi.useFakeTimers({
    toFake: ["setTimeout", "clearTimeout", "setInterval", "clearInterval", "Date"],
  });
  vi.setSystemTime(Date.UTC(2026, 11, 17, 16, 4, 30));
  const screen = await render(<MarketStatus />);
  await expect.element(screen.getByText("11:04 AM")).toBeVisible();

  useDemoSettings.setState({ clockOffset: -60 * 60 * 1000 });
  await new Promise((resolve) => requestAnimationFrame(resolve));

  expect(screen.getByText("10:04 AM").query()).not.toBeNull();
});
