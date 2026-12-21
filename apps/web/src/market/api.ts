import { demoRequest } from "./demo/demo-options.ts";

const NOT_FOUND = 404;

const MOST_FAILURES = 3;

export class NotFoundError extends Error {}

export function stockPath(path: string, symbol: string) {
  return path.replace(":symbol", encodeURIComponent(symbol));
}

export function checkResponse(path: string, response: Response) {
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

export async function getJson<Body>(
  path: string,
  params: Readonly<Record<string, string>> = {},
): Promise<Body> {
  const response = await fetch(demoRequest(path, params).address);

  checkResponse(path, response);

  return response.json() as Promise<Body>;
}
