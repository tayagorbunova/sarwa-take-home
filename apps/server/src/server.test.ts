import { mkdir, mkdtemp, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { expect, onTestFinished, test } from "vitest";
import { buildServer } from "./server.ts";

test("browsers keep the hashed app files for a year but check the page and icons every time, so a redeploy reaches every visitor", async () => {
  const webRoot = await mkdtemp(path.join(tmpdir(), "web-build-"));
  await writeFile(path.join(webRoot, "index.html"), "<!doctype html><title>App</title>");
  await writeFile(path.join(webRoot, "favicon.ico"), "icon");
  await mkdir(path.join(webRoot, "assets"));
  await writeFile(path.join(webRoot, "assets", "index-B1x2y3z4.js"), "app();");
  const server = buildServer({ webRoot });
  onTestFinished(() => server.close());

  const script = await server.inject({ url: "/assets/index-B1x2y3z4.js" });
  const page = await server.inject({ url: "/stocks/BRK.B", headers: { accept: "text/html" } });
  const icon = await server.inject({ url: "/favicon.ico" });

  expect(script.headers["cache-control"]).toBe("public, max-age=31536000, immutable");
  expect(page.headers["cache-control"]).toBe("public, max-age=0");
  expect(icon.headers["cache-control"]).toBe("public, max-age=0");
});
