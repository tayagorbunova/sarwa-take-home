import { Sparkline, type SparklinePoint, type SparklineTone } from "@/ui/sparkline/sparkline.tsx";
import { GalleryExample, GalleryExamples } from "./gallery.tsx";

type Example = {
  caption: string;
  tone: SparklineTone;
  points: readonly SparklinePoint[];
};

const MINUTES_BETWEEN_POINTS = 15;

function everyQuarterHour(values: readonly number[]) {
  return values.map((value, index) => ({ time: index * MINUTES_BETWEEN_POINTS, value }));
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
];

export function SparklineExamples() {
  return (
    <GalleryExamples layout="grid">
      {EXAMPLES.map((example) => (
        <GalleryExample key={example.caption} caption={example.caption}>
          <Sparkline points={example.points} tone={example.tone} />
        </GalleryExample>
      ))}
    </GalleryExamples>
  );
}
