const LOGOS = import.meta.glob<string>("./logos/*.svg", {
  eager: true,
  query: "?raw",
  import: "default",
});

export function logoSvg(symbol: string) {
  return LOGOS[`./logos/${symbol.toLowerCase()}.svg`];
}
