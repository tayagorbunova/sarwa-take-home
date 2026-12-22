import { pathThrough } from "./chart-scale.ts";
import styles from "./loading-line.module.css";

const CHART_WIDTH = 1000;

const HEIGHT = 248;

const AMPLITUDE = 13;

const REPEAT_WIDTH = CHART_WIDTH * 2;

const DRAWN_WIDTH = REPEAT_WIDTH + CHART_WIDTH;

const STEP = 10;

const WAVES = [
  { cycles: 3, share: 0.55 },
  { cycles: 5, share: 0.3 },
  { cycles: 1, share: 0.15 },
] as const;

function waveY(x: number) {
  const turn = (x / REPEAT_WIDTH) * 2 * Math.PI;
  const offset = WAVES.reduce((sum, wave) => sum + wave.share * Math.sin(turn * wave.cycles), 0);

  return HEIGHT / 2 + AMPLITUDE * offset;
}

const PATH = pathThrough(
  Array.from({ length: DRAWN_WIDTH / STEP + 1 }, (_, index) => {
    const x = index * STEP;

    return [x, waveY(x)] as const;
  }),
);

export function LoadingLine() {
  return (
    <div aria-hidden="true" dir="ltr" className={styles.loadingLine}>
      <svg
        viewBox={`0 0 ${DRAWN_WIDTH} ${HEIGHT}`}
        preserveAspectRatio="none"
        className={styles.wave}
      >
        <path d={PATH} className={styles.line} />
      </svg>
    </div>
  );
}
