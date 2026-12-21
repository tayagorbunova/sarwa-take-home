import { SlidersHorizontalIcon } from "@phosphor-icons/react";
import { useRef } from "react";
import { IconButton } from "@/ui/button/button.tsx";
import { Tip } from "@/ui/tip/tip.tsx";
import { GalleryExample, GalleryExamples } from "./gallery.tsx";
import styles from "./tip-examples.module.css";

export function TipExamples() {
  const anchor = useRef<HTMLButtonElement>(null);

  return (
    <GalleryExamples layout="stack">
      <GalleryExample>
        <div className={styles.frame}>
          <IconButton ref={anchor} label="Demo" icon={SlidersHorizontalIcon} />
          <Tip
            anchor={anchor}
            open
            onClose={() => {}}
            text="It’s after the close, so prices barely move. Try other hours in the demo panel."
            dismissLabel="Got it"
            side="top"
            align="start"
            collisionAvoidance={{ side: "none" }}
          />
        </div>
      </GalleryExample>
    </GalleryExamples>
  );
}
