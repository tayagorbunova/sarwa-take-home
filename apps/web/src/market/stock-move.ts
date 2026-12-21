export function stockMoveName(symbol: string) {
  return `stock-${CSS.escape(symbol)}`;
}
