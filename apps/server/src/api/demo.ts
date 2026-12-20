import { demoQuerySchema } from "@sarwa-take-home/contracts";
import type { FastifyRequest } from "fastify";
import { setTimeout } from "node:timers/promises";

const SLOW_REPLY_DELAY_MS = 2000;

export function demoTime(request: FastifyRequest) {
  return Date.now() + demoQuerySchema.parse(request.query).clockOffset;
}

export async function delayOnSlowNetwork(request: FastifyRequest) {
  const demo = demoQuerySchema.safeParse(request.query);

  if (demo.success && demo.data.slowNetwork) {
    await setTimeout(SLOW_REPLY_DELAY_MS);
  }
}
