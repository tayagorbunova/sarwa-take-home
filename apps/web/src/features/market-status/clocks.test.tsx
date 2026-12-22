import { expect, test } from "vitest";
import { render } from "vitest-browser-react";
import { Clocks } from "./clocks.tsx";

const THURSDAY_11_AM_NEW_YORK = Date.UTC(2026, 11, 17, 16);

test("a viewer in Dubai sees a second clock, You, at 8:00 PM", async () => {
  const screen = await render(
    <Clocks status={undefined} now={THURSDAY_11_AM_NEW_YORK} timeZone="Asia/Dubai" />,
  );

  await expect.element(screen.getByText("You", { exact: true })).toBeVisible();
  await expect.element(screen.getByText("8:00 PM")).toBeVisible();
});
