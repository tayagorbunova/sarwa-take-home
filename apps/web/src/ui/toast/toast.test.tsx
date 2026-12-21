import { StarIcon } from "@phosphor-icons/react";
import { useState } from "react";
import { expect, test } from "vitest";
import { page } from "vitest/browser";
import { render } from "vitest-browser-react";
import { ToastRegion, useActionToast } from "./toast.tsx";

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
