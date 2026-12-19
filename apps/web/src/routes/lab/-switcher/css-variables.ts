import type { CSSProperties } from "react";

const PX_PER_REM = 16;

export function pxToRem(px: number) {
  return `${px / PX_PER_REM}rem`;
}

export function cssVariables(variables: Record<`--${string}`, string>) {
  return variables as CSSProperties;
}
