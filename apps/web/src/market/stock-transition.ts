export function stockTransitionName(symbol: string) {
  return `stock-${CSS.escape(symbol)}`;
}
