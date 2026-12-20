import { z } from "zod";

export const sessionSchema = z.enum(["overnight", "pre-market", "regular", "after-hours"]);

export type Session = z.infer<typeof sessionSchema>;

export const marketStateSchema = z.enum([...sessionSchema.options, "closed"]);

export type MarketState = z.infer<typeof marketStateSchema>;

export const timeSchema = z.int().nonnegative();

export const holidaySchema = z.enum([
  "new-years-day",
  "martin-luther-king-jr-day",
  "washingtons-birthday",
  "good-friday",
  "memorial-day",
  "juneteenth",
  "independence-day",
  "labor-day",
  "thanksgiving-day",
  "christmas-day",
  "national-day-of-mourning",
]);

export type Holiday = z.infer<typeof holidaySchema>;

export const marketStatusSchema = z.object({
  state: marketStateSchema,
  time: timeSchema,
  changesAt: timeSchema,
  isEarlyClose: z.boolean(),
  holiday: holidaySchema.nullable(),
});

export type MarketStatus = z.infer<typeof marketStatusSchema>;
