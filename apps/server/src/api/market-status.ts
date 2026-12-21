import {
  MARKET_STATUS_PATH,
  type MarketStatus,
  marketStatusSchema,
} from "@sarwa-take-home/contracts";
import type { FastifyPluginCallback } from "fastify";
import { marketStatus } from "../market/calendar.ts";

export const marketStatusRoutes: FastifyPluginCallback = (scope, _options, done) => {
  scope.get(MARKET_STATUS_PATH, (): MarketStatus =>
    marketStatusSchema.parse(marketStatus(Date.now())),
  );

  done();
};
