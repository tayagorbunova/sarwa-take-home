export function priceText(cents: number) {
  return (cents / 100).toFixed(2);
}
