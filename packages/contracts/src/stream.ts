import { z } from "zod";
import { marketStatusSchema, timeSchema } from "./market.ts";
import { dayStatisticsSchema, symbolSchema, tradeSchema } from "./quotes.ts";

export const STREAM_CHANNELS = ["trades", "day-statistics"] as const;

export type StreamChannel = (typeof STREAM_CHANNELS)[number];

export const streamRequestSchema = z.object({
  type: z.enum(["subscribe", "unsubscribe"]),
  channel: z.enum(STREAM_CHANNELS),
  symbols: z.array(symbolSchema).min(1),
});

export type StreamRequest = z.infer<typeof streamRequestSchema>;

export const streamMessageSchema = z.discriminatedUnion("type", [
  z.object({ type: z.literal("market"), market: marketStatusSchema }),
  z.object({ type: z.literal("trades"), time: timeSchema, trades: z.array(tradeSchema) }),
  z.object({
    type: z.literal("day-statistics"),
    time: timeSchema,
    statistics: z.array(dayStatisticsSchema),
  }),
  z.object({ type: z.literal("heartbeat"), time: timeSchema }),
  z.object({ type: z.literal("error"), message: z.string() }),
]);

export type StreamMessage = z.infer<typeof streamMessageSchema>;
