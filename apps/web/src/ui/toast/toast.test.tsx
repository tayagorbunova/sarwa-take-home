import { ArrowsClockwiseIcon, StarIcon } from "@phosphor-icons/react";
import { useState } from "react";
import { afterEach, expect, test, vi } from "vitest";
import { page, userEvent } from "vitest/browser";
import { render } from "vitest-browser-react";
import { Toast, ToastRegion, useActionToast } from "./toast.tsx";

afterEach(() => {
  vi.useRealTimers();
});

async function passTime(ms: number) {
  await vi.advanceTimersByTimeAsync(ms);
  await new Promise((resolve) => requestAnimationFrame(resolve));
}

type RemoveButtonProps = {
  name: string;
};

function RemoveButton({ name }: RemoveButtonProps) {
  const showActionToast = useActionToast();
  const [isRestored, setIsRestored] = useState(false);

  function remove() {
    showActionToast({
      icon: StarIcon,
      title: "Removed from watchlist",
      description: name,
      actionLabel: "Undo",
      onAction: () => setIsRestored(true),
    });
  }

  return (
    <>
      <button type="button" onClick={remove}>
        Remove {name}
      </button>
      {isRestored && <p>{name} restored</p>}
    </>
  );
}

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

test("new text updates the same toast instead of stacking another or reading all of it again, and removing it closes the toast", async () => {
  const screen = await render(
    <ToastRegion label="Notifications">
      <Toast
        icon={ArrowsClockwiseIcon}
        title="Reconnecting in 3 sec"
        description="Prices as of 2:05 PM ET"
      />
    </ToastRegion>,
  );
  const firstToast = await page.getByRole("dialog").findElement();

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
  expect(firstToast.isConnected).toBe(true);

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

test("the action button runs its action and closes the toast", async () => {
  await render(
    <ToastRegion label="Notifications">
      <RemoveButton name="Apple" />
    </ToastRegion>,
  );

  await page.getByRole("button", { name: "Remove Apple" }).click();
  await page.getByRole("button", { name: "Undo" }).click();

  await expect.element(page.getByText("Apple restored")).toBeVisible();
  await expect.element(page.getByRole("dialog")).not.toBeInTheDocument();
});

test("a newer action toast replaces the older one as a new toast, so screen readers hear all of it and Undo only undoes the latest", async () => {
  await render(
    <ToastRegion label="Notifications">
      <RemoveButton name="Apple" />
      <RemoveButton name="Tesla" />
    </ToastRegion>,
  );

  await page.getByRole("button", { name: "Remove Apple" }).click();
  const appleToast = await page
    .getByRole("dialog", { name: "Removed from watchlist" })
    .findElement();
  await page.getByRole("button", { name: "Remove Tesla" }).click();

  await expect.poll(() => appleToast.isConnected).toBe(false);
  await expect
    .element(page.getByRole("dialog", { name: "Removed from watchlist" }))
    .toHaveAccessibleDescription("Tesla");
  expect(page.getByRole("dialog").all()).toHaveLength(1);

  await page.getByRole("button", { name: "Undo" }).click();

  await expect.element(page.getByText("Tesla restored")).toBeVisible();
  await expect.element(page.getByText("Apple restored")).not.toBeInTheDocument();
});

test("Escape closes an action toast, unlike a toast that shows a state", async () => {
  await render(
    <ToastRegion label="Notifications">
      <RemoveButton name="Apple" />
    </ToastRegion>,
  );
  await page.getByRole("button", { name: "Remove Apple" }).click();
  const toast = page.getByRole("dialog", { name: "Removed from watchlist" });
  await expect.element(toast).toBeVisible();

  toast.element().focus();
  await userEvent.keyboard("{Escape}");

  await expect.element(toast).not.toBeInTheDocument();
});

test("an action toast closes on its own after 10 seconds, while a toast that shows a state stays", async () => {
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "Date"] });
  await render(
    <ToastRegion label="Notifications">
      <Toast
        icon={ArrowsClockwiseIcon}
        title="You’re offline"
        description="Prices as of 2:05 PM ET"
      />
      <RemoveButton name="Apple" />
    </ToastRegion>,
  );

  await page.getByRole("button", { name: "Remove Apple" }).click();
  await passTime(9_900);

  expect(page.getByRole("dialog", { name: "Removed from watchlist" }).query()).not.toBeNull();

  await passTime(200);

  expect(page.getByRole("dialog", { name: "Removed from watchlist" }).query()).toBeNull();
  expect(page.getByRole("dialog", { name: "You’re offline" }).query()).not.toBeNull();
});
