import { fileURLToPath } from "node:url";
import { LOCAL_SERVER_PORT } from "@sarwa-take-home/contracts";
import { buildServer } from "./server.ts";

const WEB_BUILD = fileURLToPath(new URL("../../web/dist", import.meta.url));

const EVERY_ADDRESS = "::";

const isProduction = process.env.NODE_ENV === "production";

const server = buildServer({
  logger: true,
  webRoot: isProduction ? WEB_BUILD : undefined,
});

process.once("SIGTERM", () => {
  void server.close();
});

await server.listen({
  port: isProduction ? Number(process.env.PORT ?? LOCAL_SERVER_PORT) : LOCAL_SERVER_PORT,
  host: isProduction ? EVERY_ADDRESS : "localhost",
});
