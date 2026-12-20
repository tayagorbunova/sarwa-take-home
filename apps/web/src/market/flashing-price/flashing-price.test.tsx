import { expect, test } from "vitest";
import { render } from "vitest-browser-react";
import { parsePrice } from "@/market/price.ts";
import { FlashingPrice } from "./flashing-price.tsx";

test("a price doesn't flash when it first appears", async () => {
  await render(<FlashingPrice price={parsePrice("326.57")} />);

  expect(document.getAnimations()).toHaveLength(0);
});

test("a one-cent rise flashes", async () => {
  const screen = await render(<FlashingPrice price={parsePrice("326.57")} />);
  await screen.rerender(<FlashingPrice price={parsePrice("326.58")} />);

  expect(document.getAnimations()).not.toHaveLength(0);
});

test("a move of less than a cent doesn't flash, because the shown price stays $326.57", async () => {
  const screen = await render(<FlashingPrice price={parsePrice("326.571")} />);
  await screen.rerender(<FlashingPrice price={parsePrice("326.572")} />);

  expect(document.getAnimations()).toHaveLength(0);
});

test("a frozen price doesn't flash when a list reload changes it, because the flash marks a live move", async () => {
  const screen = await render(<FlashingPrice price={parsePrice("326.57")} isFrozen />);
  await screen.rerender(<FlashingPrice price={parsePrice("326.58")} isFrozen />);

  await expect.element(screen.getByText("$326.58")).toBeVisible();
  expect(document.getAnimations()).toHaveLength(0);
});
