import { Sparkline, type SparklinePoint, type SparklineTone } from "@/ui/sparkline/sparkline.tsx";
import { GalleryExample, GalleryExamples, GallerySection } from "./gallery-section.tsx";

type Example = {
  caption: string;
  tone: SparklineTone;
  points: readonly SparklinePoint[];
};

const MINUTES_BETWEEN_POINTS = 15;

const POINTS_IN_A_DAY = 97;

function everyQuarterHour(values: readonly number[]) {
  return values.map((value, index) => ({ time: index * MINUTES_BETWEEN_POINTS, value }));
}

function wavyDay(length: number) {
  return Array.from(
    { length },
    (_, index) => 100 + Math.sin(index / 5) * 1.5 + Math.sin(index * 1.7) * 0.4 + index * 0.04,
  );
}

const EXAMPLES: readonly Example[] = [
  {
    caption: "Rose",
    tone: "gain",
    points: everyQuarterHour([100, 99.4, 100.2, 101, 100.6, 101.8, 102.4, 102.1]),
  },
  {
    caption: "Fell",
    tone: "loss",
    points: everyQuarterHour([100, 100.8, 99.6, 98.9, 99.3, 98.2, 97.5, 97.9]),
  },
  {
    caption: "No change",
    tone: "flat",
    points: everyQuarterHour([100, 100.6, 99.5, 100.2, 99.4, 100.4, 100]),
  },
  {
    caption: "The live price 2 minutes after the last point",
    tone: "gain",
    points: [
      ...everyQuarterHour([100, 100.4, 100.1, 100.8, 100.5]),
      { time: 4 * MINUTES_BETWEEN_POINTS + 2, value: 101.2 },
    ],
  },
  {
    caption: "Stress: the day’s first two prices, seconds apart",
    tone: "loss",
    points: [
      { time: 0, value: 100 },
      { time: 0.1, value: 99.8 },
    ],
  },
  {
    caption: "Stress: a full day, 97 points",
    tone: "gain",
    points: everyQuarterHour(wavyDay(POINTS_IN_A_DAY)),
  },
  {
    caption: "Stress: one spike",
    tone: "loss",
    points: everyQuarterHour([100, 100.1, 99.9, 140, 100, 99.8, 99.7]),
  },
  {
    caption: "Stress: the same price all day",
    tone: "flat",
    points: everyQuarterHour([100, 100, 100, 100]),
  },
  { caption: "Stress: one price only", tone: "flat", points: everyQuarterHour([100]) },
];

export function SparklineSection() {
  return (
    <GallerySection
      title="Sparkline"
      description="A small line of a price over time, such as a stock’s day in the list. It fills its box, with each price placed at its time. Its colour follows the change shown beside it: green for a gain, red for a loss and grey for no change. It’s only a picture: screen readers skip it, so the price and change beside it must say the same in words."
    >
      <GalleryExamples layout="row">
        {EXAMPLES.map((example) => (
          <GalleryExample key={example.caption} caption={example.caption}>
            <Sparkline points={example.points} tone={example.tone} />
          </GalleryExample>
        ))}
      </GalleryExamples>
    </GallerySection>
  );
}
