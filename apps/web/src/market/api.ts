import type { z } from "zod";
import { demoRequest } from "./demo/demo-options.ts";

const NOT_FOUND = 404;

const MOST_FAILURES = 3;

export class NotFoundError extends Error {}

export function stockPath(path: string, symbol: string) {
  return path.replace(":symbol", encodeURIComponent(symbol));
}

function checkResponse(path: string, response: Response) {
  if (response.status === NOT_FOUND) {
    throw new NotFoundError(`${path} wasn't found`);
  }

  if (!response.ok) {
    throw new Error(`${path} failed to load with status ${response.status}`);
  }
}

export function shouldRetry(failures: number, error: Error) {
  return !(error instanceof NotFoundError) && failures < MOST_FAILURES;
}

export async function readReply<Reply>(path: string, response: Response, schema: z.ZodType<Reply>) {
  checkResponse(path, response);

  return schema.parse(await response.json());
}

export async function getReply<Reply>(
  path: string,
  schema: z.ZodType<Reply>,
  params: Readonly<Record<string, string>> = {},
) {
  const response = await fetch(demoRequest(path, params).address);

  return readReply(path, response, schema);
}
