import tokens from "@/ui/theme/tokens.css?raw";

export function readToken(name: string) {
  const value = new RegExp(`${name}:\\s*([^;]+);`).exec(tokens)?.[1];

  if (value === undefined) {
    throw new Error(`tokens.css has no ${name} token`);
  }

  return value;
}
