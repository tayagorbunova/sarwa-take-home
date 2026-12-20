export function itemAt<Item>(items: ArrayLike<Item>, index: number): Item {
  const item = items[index];

  if (item === undefined) {
    throw new RangeError(`Nothing at index ${index}`);
  }

  return item;
}
