import tokens from "@/ui/theme/tokens.css?raw";

function firstValue(pattern: RegExp, description: string) {
  const value = pattern.exec(tokens)?.[1];

  if (value === undefined) {
    throw new Error(`tokens.css has no ${description}`);
  }

  return value;
}

export function readToken(name: string) {
  return firstValue(new RegExp(`${name}:\\s*([^;]+);`), `${name} token`);
}

export function readFinePointerToken(name: string) {
  return firstValue(
    new RegExp(`@media \\(pointer: fine\\) \\{\\s*${name}:\\s*([^;]+);`),
    `fine pointer value for ${name}`,
  );
}
