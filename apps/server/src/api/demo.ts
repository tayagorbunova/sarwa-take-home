import { demoQuerySchema } from "@sarwa-take-home/contracts";
import type { FastifyPluginCallback, FastifyReply, FastifyRequest } from "fastify";
import fastifyPlugin from "fastify-plugin";
import { setTimeout } from "node:timers/promises";
import { demoClockRoutes } from "./demo-clock.ts";

declare module "fastify" {
  interface FastifyRequest {
    clockOffset: number;
    replyDelay: number;
    messageDelay: number;
  }
}

const SECOND_MS = 1000;

const SLOW_REPLY_DELAY_MS = 2 * SECOND_MS;

const SLOW_MESSAGE_DELAY_MS = 8 * SECOND_MS;

async function applyDemo(request: FastifyRequest, reply: FastifyReply) {
  const demo = demoQuerySchema.parse(request.query);

  request.clockOffset = demo.clockOffset;

  if (demo.slowNetwork) {
    request.replyDelay = SLOW_REPLY_DELAY_MS;
    request.messageDelay = SLOW_MESSAGE_DELAY_MS;
  }

  if (demo.dropConnection && request.headers.upgrade === "websocket") {
    await reply.code(503).send({ message: "The demo dropped the connection" });
  }
}

async function delayReply(request: FastifyRequest) {
  if (request.replyDelay > 0) {
    await setTimeout(request.replyDelay);
  }
}

const demoPlugin: FastifyPluginCallback = (scope, _options, done) => {
  scope.decorateRequest("clockOffset", 0);
  scope.decorateRequest("replyDelay", 0);
  scope.decorateRequest("messageDelay", 0);
  scope.addHook("onRequest", applyDemo);
  scope.addHook("onSend", delayReply);
  void scope.register(demoClockRoutes);
  done();
};

export const demo = fastifyPlugin(demoPlugin);
