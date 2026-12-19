import { GallerySection } from "./gallery-section.tsx";
import styles from "./motion-section.module.css";
import { readToken } from "./read-token.ts";
import { TokenList, TokenRow } from "./token-list.tsx";

const DURATIONS = [
  { name: "--duration-fast", use: "Presses" },
  { name: "--duration-normal", use: "Colour changes, such as hover" },
  { name: "--duration-slow", use: "Movement, such as the selected option sliding across" },
];

const EASINGS = [
  { name: "--easing-out", use: "Presses: starts fast and settles gently" },
  { name: "--easing-drawer", use: "Movement from one place to another" },
];

const BEZIER_POINTS = 4;

function cubicBezierPoints(value: string) {
  const points = value.match(/-?\d*\.?\d+/g)?.map(Number) ?? [];
  const [x1, y1, x2, y2] = points;

  if (
    points.length !== BEZIER_POINTS ||
    x1 === undefined ||
    y1 === undefined ||
    x2 === undefined ||
    y2 === undefined
  ) {
    throw new Error(`Expected a cubic-bezier() easing, got "${value}"`);
  }

  return { x1, y1, x2, y2 };
}

function EasingCurve({ value }: { value: string }) {
  const points = cubicBezierPoints(value);

  return (
    <svg aria-hidden="true" className={styles.curve} viewBox="-0.05 -0.05 1.1 1.1">
      <path
        d={`M0 1 C${points.x1} ${1 - points.y1} ${points.x2} ${1 - points.y2} 1 0`}
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  );
}

export function MotionSection() {
  return (
    <GallerySection
      title="Motion"
      description="Short and quick. Colour changes fade, presses shrink a little and selections slide. With reduced motion, nothing moves or shrinks, and colours still fade."
    >
      <TokenList>
        {DURATIONS.map((duration) => (
          <TokenRow
            key={duration.name}
            name={duration.name}
            detail={duration.use}
            sample={<span className={styles.duration}>{readToken(duration.name)}</span>}
          />
        ))}
        {EASINGS.map((easing) => (
          <TokenRow
            key={easing.name}
            name={easing.name}
            detail={`${easing.use}: ${readToken(easing.name)}`}
            sample={<EasingCurve value={readToken(easing.name)} />}
          />
        ))}
      </TokenList>
    </GallerySection>
  );
}
