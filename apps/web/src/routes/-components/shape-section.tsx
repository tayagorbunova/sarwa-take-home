import { GallerySection } from "./gallery-section.tsx";
import { readFinePointerToken, readToken } from "./read-token.ts";
import styles from "./shape-section.module.css";
import { TokenList, TokenRow } from "./token-list.tsx";

const SPACES = [
  "--space-1",
  "--space-2",
  "--space-3",
  "--space-4",
  "--space-6",
  "--space-8",
  "--space-10",
  "--space-16",
];

const RADII = ["--radius-sm", "--radius-md", "--radius-lg", "--radius-full"];

const ICON_SIZES = ["--icon-size", "--icon-size-small"];

const LAYERS = [
  { name: "--z-navigation", use: "the phone navigation floats above the page" },
  { name: "--z-popover", use: "popovers float above the navigation" },
  { name: "--z-toast", use: "toasts float above popovers" },
];

export function ShapeSection() {
  return (
    <GallerySection
      title="Space, corners, sizes, layers and focus"
      description="Spacing grows in steps of 0.25rem, and each token is named after its number of steps. Corners are gently rounded, or fully round for pills. Small controls are 44px for touch, and smaller with a mouse. Icons are 20px, or 16px beside small text and inside other controls, so they grow with the text size. Layers say what floats above what. Keyboard focus shows as a ring set slightly apart from the element."
    >
      <TokenList>
        {SPACES.map((name) => (
          <TokenRow
            key={name}
            name={name}
            detail={readToken(name)}
            sample={
              <span
                aria-hidden="true"
                className={styles.space}
                style={{ inlineSize: `var(${name})` }}
              />
            }
          />
        ))}
        {RADII.map((name) => (
          <TokenRow
            key={name}
            name={name}
            detail={readToken(name)}
            sample={
              <span
                aria-hidden="true"
                className={styles.corner}
                style={{ borderRadius: `var(${name})` }}
              />
            }
          />
        ))}
        <TokenRow
          name="--control-size"
          detail={`${readToken("--control-size")} for touch, ${readFinePointerToken("--control-size")} with a mouse or trackpad`}
          sample={<span aria-hidden="true" className={styles.control} />}
        />
        {ICON_SIZES.map((name) => (
          <TokenRow
            key={name}
            name={name}
            detail={readToken(name)}
            sample={
              <span
                aria-hidden="true"
                className={styles.icon}
                style={{ inlineSize: `var(${name})` }}
              />
            }
          />
        ))}
        {LAYERS.map((layer) => (
          <TokenRow
            key={layer.name}
            name={layer.name}
            detail={`${readToken(layer.name)}: ${layer.use}`}
            sample={
              <span aria-hidden="true" className={styles.layers}>
                <span className={styles.layer} />
              </span>
            }
          />
        ))}
        <TokenRow
          name="--focus-ring-color"
          detail="The ring around the element with keyboard focus"
          sample={<span aria-hidden="true" className={styles.focusRing} />}
        />
        <TokenRow
          name="--focus-ring-width"
          detail={readToken("--focus-ring-width")}
          sample={<span aria-hidden="true" className={styles.focusRing} />}
        />
        <TokenRow
          name="--focus-ring-offset"
          detail={`${readToken("--focus-ring-offset")} between the ring and the element`}
          sample={<span aria-hidden="true" className={styles.focusRing} />}
        />
      </TokenList>
    </GallerySection>
  );
}
