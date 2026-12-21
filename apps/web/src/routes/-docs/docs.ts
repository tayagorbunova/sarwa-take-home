import product from "./product.md?raw";
import scaling from "./scaling.md?raw";
import technical from "./technical.md?raw";

export const DOCS = {
  product: { title: "Product", markdown: product },
  technical: { title: "Technical", markdown: technical },
  scaling: { title: "Scaling", markdown: scaling },
} as const;

export type DocName = keyof typeof DOCS;

export const DOC_NAMES = Object.keys(DOCS) as DocName[];

export function isDocName(name: string): name is DocName {
  return Object.hasOwn(DOCS, name);
}
