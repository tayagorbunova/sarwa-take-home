import fastifyStatic from "@fastify/static";
import fastifyWebsocket from "@fastify/websocket";
import { API_PREFIX } from "@sarwa-take-home/contracts";
import Fastify, {
  type FastifyError,
  type FastifyPluginCallback,
  type FastifyReply,
  type FastifyRequest,
} from "fastify";
import { ZodError, z } from "zod";
import { delayOnSlowNetwork } from "./api/demo.ts";
import { demoClockRoutes } from "./api/demo-clock.ts";
import { marketStatusRoutes } from "./api/market-status.ts";
import { stockRoutes, UnlistedStockError } from "./api/stocks.ts";
import { streamRoutes } from "./api/stream.ts";
import type { PriceSource } from "./prices/price-source.ts";
import { createSimulator } from "./prices/simulator.ts";

type Options = {
  webRoot?: string;
  logger?: boolean;
};

function sendNotFound(reply: FastifyReply) {
  return reply.code(404).send({ message: "Not found" });
}

function servePageOrNotFound(request: FastifyRequest, reply: FastifyReply) {
  const isPageLoad = request.method === "GET" && request.headers.accept?.includes("text/html");

  if (isPageLoad) {
    return reply.sendFile("index.html");
  }

  return sendNotFound(reply);
}

function sendApiError(error: FastifyError, _request: FastifyRequest, reply: FastifyReply) {
  if (error instanceof ZodError) {
    return reply.code(400).send({ message: z.prettifyError(error) });
  }

  if (error instanceof UnlistedStockError) {
    return sendNotFound(reply);
  }

  return reply.send(error);
}

const api: FastifyPluginCallback<{ prices: PriceSource }> = (scope, options, done) => {
  scope.setNotFoundHandler((_request, reply) => sendNotFound(reply));
  scope.setErrorHandler(sendApiError);
  scope.addHook("onSend", delayOnSlowNetwork);
  void scope.register(stockRoutes, { prices: options.prices });
  void scope.register(demoClockRoutes);
  void scope.register(marketStatusRoutes);
  void scope.register(streamRoutes, { prices: options.prices });
  done();
};

export function buildServer(options: Options) {
  const server = Fastify({ logger: options.logger ?? false });

  void server.register(fastifyWebsocket);
  void server.register(api, { prefix: API_PREFIX, prices: createSimulator() });

  if (options.webRoot) {
    void server.register(fastifyStatic, { root: options.webRoot, wildcard: false });
    server.setNotFoundHandler(servePageOrNotFound);
  }

  return server;
}
