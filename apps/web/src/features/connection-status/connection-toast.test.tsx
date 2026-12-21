import { afterEach, expect, test, vi } from "vitest";
import { page } from "vitest/browser";
import { render } from "vitest-browser-react";
import { ToastRegion } from "@/ui/toast/toast.tsx";
import { ConnectionToast } from "./connection-toast.tsx";

const NOW = Date.UTC(2026, 11, 18, 19, 5, 30);

const PRICES_AS_OF = Date.UTC(2026, 11, 18, 19, 5);

afterEach(() => {
  vi.useRealTimers();
});

async function passTime(ms: number) {
  await vi.advanceTimersByTimeAsync(ms);
  await new Promise((resolve) => requestAnimationFrame(resolve));
}

test("screen readers hear Connection lost, not a countdown that changes every second", async () => {
  await render(
    <ToastRegion label="Notifications">
      <ConnectionToast
        connection={{
          kind: "reconnecting",
          asOf: PRICES_AS_OF,
          retry: { kind: "waiting", at: Date.now() + 15_000 },
        }}
      />
    </ToastRegion>,
  );

  await expect.element(page.getByText(/^Reconnecting in \d+ sec$/)).toBeVisible();
  await expect
    .element(page.getByRole("dialog", { name: "Connection lost", exact: true }))
    .toBeVisible();
});

test("the countdown ticks on the retry's own seconds, so 14.2 seconds left shows 15 sec, then 14 sec 200 ms later", async () => {
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "Date"] });
  vi.setSystemTime(NOW);

  await render(
    <ToastRegion label="Notifications">
      <ConnectionToast
        connection={{
          kind: "reconnecting",
          asOf: PRICES_AS_OF,
          retry: { kind: "waiting", at: NOW + 14_200 },
        }}
      />
    </ToastRegion>,
  );

  expect(page.getByText("Reconnecting in 15 sec").query()).not.toBeNull();

  await passTime(200);

  expect(page.getByText("Reconnecting in 14 sec").query()).not.toBeNull();
});

test("an overdue retry, as in a background tab whose timers run late, shows Reconnecting… instead of 0 sec", async () => {
  await render(
    <ToastRegion label="Notifications">
      <ConnectionToast
        connection={{
          kind: "reconnecting",
          asOf: PRICES_AS_OF,
          retry: { kind: "waiting", at: Date.now() - 5000 },
        }}
      />
    </ToastRegion>,
  );

  await expect.element(page.getByText("Reconnecting…")).toBeVisible();
});

test("going from Reconnecting… to the countdown updates the same toast, so screen readers don't hear it again", async () => {
  const screen = await render(
    <ToastRegion label="Notifications">
      <ConnectionToast
        connection={{ kind: "reconnecting", asOf: PRICES_AS_OF, retry: { kind: "trying" } }}
      />
    </ToastRegion>,
  );
  await expect.element(page.getByText("Reconnecting…")).toBeVisible();

  await screen.rerender(
    <ToastRegion label="Notifications">
      <ConnectionToast
        connection={{
          kind: "reconnecting",
          asOf: PRICES_AS_OF,
          retry: { kind: "waiting", at: Date.now() + 2000 },
        }}
      />
    </ToastRegion>,
  );

  await expect.element(page.getByText(/^Reconnecting in \d+ sec$/)).toBeVisible();
  expect(page.getByRole("dialog").all()).toHaveLength(1);
});

test("the time prices froze shows in New York time, as Prices as of 2:05 PM ET", async () => {
  await render(
    <ToastRegion label="Notifications">
      <ConnectionToast connection={{ kind: "offline", asOf: PRICES_AS_OF }} />
    </ToastRegion>,
  );

  await expect
    .element(page.getByRole("dialog", { name: "You’re offline" }))
    .toHaveAccessibleDescription("Prices as of 2:05 PM ET");
});

test("with no prices loaded yet, the toast says Prices show once connected", async () => {
  await render(
    <ToastRegion label="Notifications">
      <ConnectionToast connection={{ kind: "offline", asOf: undefined }} />
    </ToastRegion>,
  );

  await expect
    .element(page.getByRole("dialog", { name: "You’re offline" }))
    .toHaveAccessibleDescription("Prices show once connected");
});

test("late prices say how far behind they are", async () => {
  await render(
    <ToastRegion label="Notifications">
      <ConnectionToast connection={{ kind: "late", secondsBehind: 8 }} />
    </ToastRegion>,
  );

  await expect.element(page.getByText("Prices are running late")).toBeVisible();
  await expect.element(page.getByText("About 8 sec behind")).toBeVisible();
});
