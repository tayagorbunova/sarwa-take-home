import fastifyStatic from "@fastify/static";
import { API_PREFIX } from "@sarwa-take-home/contracts";
import Fastify, {
  type FastifyPluginCallback,
  type FastifyReply,
  type FastifyRequest,
} from "fastify";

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

const api: FastifyPluginCallback = (scope, _options, done) => {
  scope.setNotFoundHandler((_request, reply) => sendNotFound(reply));
  done();
};

export function buildServer(options: Options) {
  const server = Fastify({ logger: options.logger ?? false });

  void server.register(api, { prefix: API_PREFIX });

  if (options.webRoot) {
    void server.register(fastifyStatic, { root: options.webRoot, wildcard: false });
    server.setNotFoundHandler(servePageOrNotFound);
  }

  return server;
}
