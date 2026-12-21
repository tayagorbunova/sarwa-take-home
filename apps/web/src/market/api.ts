import { demoRequest } from "./demo/demo-options.ts";

export function stockPath(path: string, symbol: string) {
  return path.replace(":symbol", encodeURIComponent(symbol));
}

export async function getJson<Body>(
  path: string,
  params: Readonly<Record<string, string>> = {},
): Promise<Body> {
  const response = await fetch(demoRequest(path, params).address);

  if (!response.ok) {
    throw new Error(`${path} failed to load with status ${response.status}`);
  }

  return response.json() as Promise<Body>;
}
