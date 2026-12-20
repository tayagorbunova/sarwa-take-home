import { ArrowsClockwiseIcon } from "@phosphor-icons/react";
import { expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import { render } from "vitest-browser-react";
import { Toast, ToastRegion } from "./toast.tsx";

test("screen readers hear the spoken title, not a visible title that changes every second", async () => {
  await render(
    <ToastRegion label="Notifications">
      <Toast
        icon={ArrowsClockwiseIcon}
        title="Reconnecting in 3 sec"
        spokenTitle="Connection lost"
        description="Prices as of 2:05 PM ET"
      />
    </ToastRegion>,
  );

  await expect.element(page.getByText("Reconnecting in 3 sec")).toBeVisible();
  await expect
    .element(page.getByRole("dialog", { name: "Connection lost", exact: true }))
    .toHaveAccessibleDescription("Prices as of 2:05 PM ET");
});

test("new text updates the same toast instead of stacking another, and removing it closes the toast", async () => {
  const screen = await render(
    <ToastRegion label="Notifications">
      <Toast
        icon={ArrowsClockwiseIcon}
        title="Reconnecting in 3 sec"
        description="Prices as of 2:05 PM ET"
      />
    </ToastRegion>,
  );

  await screen.rerender(
    <ToastRegion label="Notifications">
      <Toast
        icon={ArrowsClockwiseIcon}
        title="Reconnecting in 2 sec"
        description="Prices as of 2:05 PM ET"
      />
    </ToastRegion>,
  );

  await expect.element(page.getByText("Reconnecting in 2 sec")).toBeVisible();
  expect(page.getByRole("dialog").all()).toHaveLength(1);

  await screen.rerender(<ToastRegion label="Notifications">{null}</ToastRegion>);

  await expect.element(page.getByRole("dialog")).not.toBeInTheDocument();
});

test("Escape doesn't close the toast, because it shows a state that only its owner can end", async () => {
  await render(
    <ToastRegion label="Notifications">
      <Toast
        icon={ArrowsClockwiseIcon}
        title="You’re offline"
        description="Prices as of 2:05 PM ET"
      />
    </ToastRegion>,
  );
  const toast = page.getByRole("dialog", { name: "You’re offline" });
  await expect.element(toast).toBeVisible();

  toast.element().focus();
  await userEvent.keyboard("{Escape}");

  await expect.element(toast).toBeVisible();
});
