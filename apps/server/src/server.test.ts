import { mkdir, mkdtemp, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { beforeAll, expect, onTestFinished, test } from "vitest";
import { buildServer } from "./server.ts";

const APP_PAGE = "<!doctype html><title>App</title>";

let webRoot = "";

beforeAll(async () => {
  webRoot = await mkdtemp(path.join(tmpdir(), "web-build-"));
  await writeFile(path.join(webRoot, "index.html"), APP_PAGE);
  await writeFile(path.join(webRoot, "favicon.ico"), "icon");
  await mkdir(path.join(webRoot, "assets"));
  await writeFile(path.join(webRoot, "assets", "index-B1x2y3z4.js"), "app();");
});

test("a reload on any page address still opens the app", async () => {
  const server = buildServer({ webRoot });
  onTestFinished(() => server.close());

  const response = await server.inject({
    url: "/stocks/BRK.B?period=1Y",
    headers: { accept: "text/html" },
  });

  expect(response.statusCode).toBe(200);
  expect(response.body).toBe(APP_PAGE);
});

test("an unknown API address returns 404, not the app page", async () => {
  const server = buildServer({ webRoot });
  onTestFinished(() => server.close());

  const response = await server.inject({
    url: "/api/unknown",
    headers: { accept: "text/html" },
  });

  expect(response.statusCode).toBe(404);
  expect(response.headers["content-type"]).toContain("application/json");
});

test("a missing script returns 404, not the app page, so an outdated script fails clearly", async () => {
  const server = buildServer({ webRoot });
  onTestFinished(() => server.close());

  const response = await server.inject({
    url: "/assets/index-old.js",
    headers: { accept: "*/*" },
  });

  expect(response.statusCode).toBe(404);
  expect(response.body).not.toBe(APP_PAGE);
});

test("browsers keep the hashed app files for a year but check the page and icons every time, so a redeploy reaches every visitor", async () => {
  const server = buildServer({ webRoot });
  onTestFinished(() => server.close());

  const script = await server.inject({ url: "/assets/index-B1x2y3z4.js" });
  const page = await server.inject({ url: "/stocks/AAPL", headers: { accept: "text/html" } });
  const icon = await server.inject({ url: "/favicon.ico" });

  expect(script.headers["cache-control"]).toBe("public, max-age=31536000, immutable");
  expect(page.headers["cache-control"]).toBe("public, max-age=0");
  expect(icon.headers["cache-control"]).toBe("public, max-age=0");
});
