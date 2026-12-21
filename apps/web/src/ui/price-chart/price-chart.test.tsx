import { useState } from "react";
import { expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import { render } from "vitest-browser-react";
import { type ChartCandle, type ChartSelection, NO_SELECTION, PriceChart } from "./price-chart.tsx";

const CENT = 0.01;

const SPOKEN = ["9:30 AM, $100.00", "9:35 AM, $101.50", "9:40 AM, $99.25"];

function formatDollars(price: number, step: number) {
  return step >= 1 ? `$${price.toFixed(0)}` : `$${price.toFixed(2)}`;
}

type ChartWithReadoutProps = {
  prices: readonly number[];
};

function ChartWithReadout({ prices }: ChartWithReadoutProps) {
  const [selection, setSelection] = useState<ChartSelection>(NO_SELECTION);
  const shown = selection.hovered ?? selection.pinned;
  const readout = shown === null ? "Live" : `$${prices[shown]?.toFixed(2)}`;

  return (
    <div style={{ inlineSize: "40rem" }}>
      <output>{readout}</output>
      <PriceChart
        label="Apple price chart, 1 day"
        summary="From $100.00 to $99.25, down 0.75%"
        describePoint={(index) => SPOKEN[index] ?? ""}
        series={{
          kind: "line",
          points: prices.map((price, index) => ({ at: index, price })),
          tone: "loss",
          timeTag: () => "9:30 AM ET",
        }}
        domain={[0, prices.length - 1]}
        timeMarks={[]}
        formatPrice={formatDollars}
        smallestPriceStep={CENT}
        selection={selection}
        onSelectionChange={setSelection}
      />
    </div>
  );
}

async function priceLabels(prices: readonly number[]) {
  const screen = await render(<ChartWithReadout prices={prices} />);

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

test("arrow keys move the chart's cursor and read out the price", async () => {
  await render(<ChartWithReadout prices={[100, 101.5, 99.25]} />);
  const chart = page.getByRole("slider", { name: "Apple price chart, 1 day" });

  await userEvent.tab();

  await expect.element(chart).toHaveFocus();
  await expect.element(chart).toHaveAttribute("aria-valuetext", "9:40 AM, $99.25");
  await expect.element(chart).toHaveAccessibleDescription("From $100.00 to $99.25, down 0.75%");

  await userEvent.keyboard("{ArrowLeft}");

  await expect.element(chart).toHaveAttribute("aria-valuetext", "9:35 AM, $101.50");
  await expect.element(page.getByRole("status")).toHaveTextContent("$101.50");

  await userEvent.keyboard("{Home}");

  await expect.element(chart).toHaveAttribute("aria-valuetext", "9:30 AM, $100.00");
  await expect.element(page.getByRole("status")).toHaveTextContent("$100.00");

  await userEvent.tab();

  await expect.element(page.getByRole("status")).toHaveTextContent("Live");
});

const CANDLES: readonly ChartCandle[] = [
  { start: 0, open: 100, high: 102, low: 99, close: 101.5 },
  { start: 3, open: 101.5, high: 101.8, low: 98.6, close: 99.25 },
];

const CANDLE_TIMES = ["9:30 AM", "11:00 AM"];

function CandleChart() {
  const [selection, setSelection] = useState<ChartSelection>(NO_SELECTION);

  return (
    <div style={{ inlineSize: "40rem" }}>
      <PriceChart
        label="Apple price chart, 1 day"
        summary="From $100.00 to $99.25, down 0.75%"
        describePoint={(index) => `${CANDLE_TIMES[index]}, close $${CANDLES[index]?.close}`}
        series={{
          kind: "candles",
          candles: CANDLES,
          colouring: "by direction",
          slot: 1,
          box: (index) => `${CANDLE_TIMES[index]}: high $${CANDLES[index]?.high}`,
        }}
        domain={[0, 4]}
        timeMarks={[]}
        formatPrice={formatDollars}
        smallestPriceStep={CENT}
        selection={selection}
        onSelectionChange={setSelection}
      />
    </div>
  );
}

test("arrow keys step through candles and show each one's box", async () => {
  await render(<CandleChart />);
  const chart = page.getByRole("slider", { name: "Apple price chart, 1 day" });

  await userEvent.tab();

  await expect.element(chart).toHaveAttribute("aria-valuetext", "11:00 AM, close $99.25");
  await expect.element(page.getByText("11:00 AM: high $101.8")).toBeVisible();

  await userEvent.keyboard("{ArrowLeft}");

  await expect.element(chart).toHaveAttribute("aria-valuetext", "9:30 AM, close $101.5");
  await expect.element(page.getByText("9:30 AM: high $102")).toBeVisible();
  await expect.element(page.getByText("11:00 AM: high $101.8")).not.toBeInTheDocument();
});
