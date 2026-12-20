import { z } from "zod";
import { marketStateSchema } from "./market.ts";

const SECOND_MS = 1000;

const LONGEST_CLOCK_OFFSET_MS = 14 * 24 * 60 * 60 * SECOND_MS;

export const clockOffsetSchema = z.coerce
  .number()
  .int()
  .multipleOf(SECOND_MS)
  .min(-LONGEST_CLOCK_OFFSET_MS)
  .max(0);

export const demoQuerySchema = z.object({
  clockOffset: clockOffsetSchema.default(0),
  slowNetwork: z.stringbool().default(false),
});

export const streamDemoQuerySchema = demoQuerySchema.extend({
  dropConnection: z.stringbool().default(false),
});

export const demoClockQuerySchema = z.object({ state: marketStateSchema });

export const demoClockSchema = z.object({ clockOffset: clockOffsetSchema });

export type DemoClock = z.infer<typeof demoClockSchema>;
