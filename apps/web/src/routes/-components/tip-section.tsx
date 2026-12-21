import { SlidersHorizontalIcon } from "@phosphor-icons/react";
import { type ComponentProps, useRef, useState } from "react";
import { Button, IconButton } from "@/ui/button/button.tsx";
import { Tip } from "@/ui/tip/tip.tsx";
import { GalleryExample, GalleryExamples, GallerySection } from "./gallery-section.tsx";
import styles from "./tip-section.module.css";

type Example = Pick<ComponentProps<typeof Tip>, "text" | "side" | "align"> & {
  caption: string;
};

const EXAMPLES: readonly Example[] = [
  {
    caption: "Above, as on phones",
    text: "It’s after the close, so prices barely move. Try other hours in the demo panel.",
    side: "top",
    align: "center",
  },
  {
    caption: "Beside, as on desktop",
    text: "The market is closed right now. Try other hours in the demo panel.",
    side: "inline-end",
    align: "end",
  },
  {
    caption: "Stress: text longer than the tip, with one unbreakable word",
    text: "The market is closed right now, so prices barely move until the overnight session opens this evening. Supercalifragilisticexpialidocious.",
    side: "bottom",
    align: "start",
  },
];

function TipExample({ text, side, align }: Omit<Example, "caption">) {
  const anchor = useRef<HTMLButtonElement>(null);
  const [isOpen, setIsOpen] = useState(true);

  return (
    <div className={styles.frame}>
      <IconButton ref={anchor} label="Demo" icon={SlidersHorizontalIcon} />
      <Tip
        anchor={anchor}
        open={isOpen}
        onClose={() => setIsOpen(false)}
        text={text}
        dismissLabel="Got it"
        side={side}
        align={align}
      />
      <Button onClick={() => setIsOpen(true)}>Show again</Button>
    </div>
  );
}

export function TipSection() {
  return (
    <GallerySection
      title="Tip"
      description="A black hint that points at a control once, such as the demo panel's button when the market is quiet. It doesn't take focus. Got it, the Escape key or a click outside closes it."
    >
      <GalleryExamples layout="column">
        {EXAMPLES.map((example) => (
          <GalleryExample key={example.caption} caption={example.caption}>
            <TipExample text={example.text} side={example.side} align={example.align} />
          </GalleryExample>
        ))}
      </GalleryExamples>
    </GallerySection>
  );
}
