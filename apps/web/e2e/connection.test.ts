import { expect, test, type WebSocketRoute } from "@playwright/test";
import { API_PREFIX, STREAM_PATH } from "@sarwa-take-home/contracts";

const MUTED_TEXT = "oklch(0 0 0 / 0.6)";

test.use({ colorScheme: "light" });

test("a dropped connection shows reconnecting with grey prices, then Back online", async ({
  page,
}) => {
  let isDown = false;
  const connected: WebSocketRoute[] = [];

  await page.routeWebSocket(
    (url) => url.pathname === `${API_PREFIX}${STREAM_PATH}`,
    async (socket) => {
      if (isDown) {
        await socket.close();
        return;
      }

      socket.connectToServer();
      connected.push(socket);
    },
  );

  await page.goto("/");
  const applePrice = page
    .getByRole("listitem")
    .filter({ hasText: "Apple" })
    .getByText(/^\$[\d,]+\.\d{2}$/);
  await expect(applePrice).toBeVisible();
  await expect(
    page.getByRole("region", { name: "Market status" }).getByRole("status"),
  ).not.toBeEmpty();

  isDown = true;
  await Promise.all(connected.map((socket) => socket.close()));

  await expect(page.getByRole("dialog", { name: "Connection lost" })).toBeVisible();
  await expect(applePrice).toHaveCSS("color", MUTED_TEXT);

  isDown = false;

  await expect(page.getByRole("dialog", { name: "Back online" })).toBeVisible();
  await expect(applePrice).not.toHaveCSS("color", MUTED_TEXT);
});
