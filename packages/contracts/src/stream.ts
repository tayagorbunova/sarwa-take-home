import { z } from "zod";
import { marketStatusSchema, timeSchema } from "./market.ts";
import { quoteSchema, symbolSchema } from "./quotes.ts";

export const streamRequestSchema = z.discriminatedUnion("type", [
  z.object({ type: z.literal("subscribe"), symbols: z.array(symbolSchema).min(1) }),
  z.object({ type: z.literal("unsubscribe"), symbols: z.array(symbolSchema).min(1) }),
]);

export type StreamRequest = z.infer<typeof streamRequestSchema>;

export const streamMessageSchema = z.discriminatedUnion("type", [
  z.object({ type: z.literal("market"), market: marketStatusSchema }),
  z.object({ type: z.literal("quotes"), time: timeSchema, quotes: z.array(quoteSchema) }),
  z.object({ type: z.literal("heartbeat"), time: timeSchema }),
  z.object({ type: z.literal("error"), message: z.string() }),
]);

export type StreamMessage = z.infer<typeof streamMessageSchema>;
