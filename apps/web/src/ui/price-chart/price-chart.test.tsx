import { expect, test } from "vitest";
import { render } from "vitest-browser-react";
import { type ChartPoint, PriceChart } from "./price-chart.tsx";

const CENT = 0.01;

function formatDollars(price: number, step: number) {
  return step >= 1 ? `$${price.toFixed(0)}` : `$${price.toFixed(2)}`;
}

function evenlySpaced(prices: readonly number[]): ChartPoint[] {
  return prices.map((price, index) => ({ at: index, price }));
}

async function priceLabels(prices: readonly number[]) {
  const screen = await render(
    <div style={{ inlineSize: "40rem", blockSize: "15.5rem" }}>
      <PriceChart
        points={evenlySpaced(prices)}
        domain={[0, prices.length - 1]}
        timeMarks={[]}
        tone="gain"
        formatPrice={formatDollars}
        smallestPriceStep={CENT}
      />
    </div>,
  );

  return [...screen.container.querySelectorAll("text")].map((label) => label.textContent);
}

test("labels prices at round whole dollars once a step reaches a dollar", async () => {
  const labels = await priceLabels([274.3, 276.9, 275.2, 278.4, 279.8]);

  expect(labels).toEqual(["$274", "$276", "$278"]);
});

test("labels a chart that moves less than a cent once, instead of repeating the same cent", async () => {
  const labels = await priceLabels([0.5, 0.501, 0.502, 0.501]);

  expect(labels).toEqual(["$0.50"]);
});
