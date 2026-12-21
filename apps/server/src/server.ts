import path from "node:path";
import { constants } from "node:zlib";
import fastifyCompress from "@fastify/compress";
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
import { demo } from "./api/demo.ts";
import { marketStatusRoutes } from "./api/market-status.ts";
import { stockRoutes, UnlistedStockError } from "./api/stocks.ts";
import { streamRoutes } from "./api/stream.ts";
import type { PriceSource } from "./prices/price-source.ts";
import { createSimulator } from "./prices/simulator.ts";

const BROTLI_QUALITY = 5;

const LARGEST_SOCKET_MESSAGE_BYTES = 16 * 1024;

const HASHED_FILES_FOLDER = "assets";

const HASHED_FILE_CACHE = "public, max-age=31536000, immutable";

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

function cacheHashedFiles(webRoot: string) {
  const hashedFiles = path.join(webRoot, HASHED_FILES_FOLDER) + path.sep;

  return (reply: FastifyReply, filePath: string) => {
    if (filePath.startsWith(hashedFiles)) {
      reply.header("cache-control", HASHED_FILE_CACHE);
    }
  };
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
  void scope.register(demo);
  void scope.register(stockRoutes, { prices: options.prices });
  void scope.register(marketStatusRoutes);
  void scope.register(streamRoutes, { prices: options.prices });
  done();
};

export function buildServer(options: Options) {
  const server = Fastify({ logger: options.logger ?? false });

  void server.register(fastifyCompress, {
    encodings: ["br", "gzip"],
    brotliOptions: { params: { [constants.BROTLI_PARAM_QUALITY]: BROTLI_QUALITY } },
    globalDecompression: false,
  });
  void server.register(fastifyWebsocket, {
    options: { maxPayload: LARGEST_SOCKET_MESSAGE_BYTES },
  });
  void server.register(api, { prefix: API_PREFIX, prices: createSimulator() });

  if (options.webRoot) {
    void server.register(fastifyStatic, {
      root: options.webRoot,
      wildcard: false,
      setHeaders: cacheHashedFiles(options.webRoot),
    });
    server.setNotFoundHandler(servePageOrNotFound);
  }

  return server;
}
