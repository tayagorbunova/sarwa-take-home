import {
  DEMO_CLOCK_PATH,
  type DemoClock,
  demoClockQuerySchema,
  demoClockSchema,
} from "@sarwa-take-home/contracts";
import type { FastifyPluginCallback } from "fastify";
import { latestStateStart } from "../market/calendar.ts";

const SECOND_MS = 1000;

const TIME_INTO_STATE_MS = 32 * 60 * SECOND_MS;

export const demoClockRoutes: FastifyPluginCallback = (scope, _options, done) => {
  scope.get(DEMO_CLOCK_PATH, (request): DemoClock => {
    const state = demoClockQuerySchema.parse(request.query).state;
    const now = Date.now();
    const target = latestStateStart(state, now - TIME_INTO_STATE_MS) + TIME_INTO_STATE_MS;

    return demoClockSchema.parse({
      clockOffset: Math.floor((target - now) / SECOND_MS) * SECOND_MS,
    });
  });

  done();
};
