import { afterEach, expect, test, vi } from "vitest";
import { render } from "vitest-browser-react";
import { MarketStatus } from "./market-status.tsx";

afterEach(() => {
  vi.useRealTimers();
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
