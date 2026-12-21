import { expect, test } from "vitest";
import { page } from "vitest/browser";
import { render } from "vitest-browser-react";
import { ToastRegion } from "@/ui/toast/toast.tsx";
import { ConnectionToast } from "./connection-toast.tsx";

const PRICES_AS_OF = Date.UTC(2026, 11, 18, 19, 5);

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
