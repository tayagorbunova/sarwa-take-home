import { useState } from "react";
import { expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import { render } from "vitest-browser-react";
import { type ChartSelection, NO_SELECTION } from "./chart-selection.ts";
import { PriceChart } from "./price-chart.tsx";

const CENT = 0.01;

const PRICES = [100, 101.5, 99.25];

const SPOKEN = ["9:30 AM, $100.00", "9:35 AM, $101.50", "9:40 AM, $99.25"];

function formatDollars(price: number) {
  return `$${price.toFixed(2)}`;
}

function ChartWithReadout() {
  const [selection, setSelection] = useState<ChartSelection>(NO_SELECTION);
  const shown = selection.hovered ?? selection.pinned;
  const readout = shown === null ? "Live" : `$${PRICES[shown]?.toFixed(2)}`;

  return (
    <div style={{ inlineSize: "40rem" }}>
      <output>{readout}</output>
      <PriceChart
        label="Apple price chart, 1 day"
        summary="From $100.00 to $99.25, down 0.75%"
        describePoint={(index) => SPOKEN[index] ?? ""}
        series={{
          kind: "line",
          points: PRICES.map((price, index) => ({ at: index, price })),
          tone: "loss",
          timeTag: () => "9:30 AM ET",
        }}
        domain={[0, PRICES.length - 1]}
        timeMarks={[]}
        formatPrice={formatDollars}
        smallestPriceStep={CENT}
        selection={selection}
        onSelectionChange={setSelection}
      />
    </div>
  );
}

test("arrow keys move the chart's cursor and read out the price", async () => {
  await render(<ChartWithReadout />);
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
