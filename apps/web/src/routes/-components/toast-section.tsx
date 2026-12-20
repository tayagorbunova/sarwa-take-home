import { ArrowsClockwiseIcon, CheckIcon, WifiSlashIcon } from "@phosphor-icons/react";
import { type ReactNode, useState } from "react";
import { Toast, ToastRegion } from "@/ui/toast/toast.tsx";
import { GalleryExample, GalleryExamples, GallerySection } from "./gallery-section.tsx";
import styles from "./toast-section.module.css";

type ToastStageProps = {
  label: string;
  size?: "regular" | "tall";
  children: ReactNode;
};

function ToastStage({ label, size = "regular", children }: ToastStageProps) {
  const [stage, setStage] = useState<HTMLDivElement | null>(null);

  return (
    <div ref={setStage} className={styles.stage} data-size={size}>
      {stage && (
        <ToastRegion label={label} container={stage}>
          {children}
        </ToastRegion>
      )}
    </div>
  );
}

export function ToastSection() {
  return (
    <GallerySection
      title="Toast"
      description="A small message that floats in the top end corner, or centred at the top on phones. It stays until the code that showed it takes it away, and new text updates it in place. Screen readers hear it once when it appears and again when its words change. A title that changes every second, like a countdown, gets a steady spoken title instead. Each box below stands for the corner of a screen."
    >
      <GalleryExamples layout="row">
        <GalleryExample caption="Reconnecting. Screen readers hear “Connection lost”, not the countdown.">
          <ToastStage label="Reconnecting example">
            <Toast
              icon={ArrowsClockwiseIcon}
              title="Reconnecting in 15 sec"
              spokenTitle="Connection lost"
              description="Prices as of 2:05 PM ET"
            />
          </ToastStage>
        </GalleryExample>
        <GalleryExample caption="Offline">
          <ToastStage label="Offline example">
            <Toast
              icon={WifiSlashIcon}
              title="You’re offline"
              description="Prices as of 2:05 PM ET"
            />
          </ToastStage>
        </GalleryExample>
        <GalleryExample caption="Back online">
          <ToastStage label="Back online example">
            <Toast icon={CheckIcon} title="Back online" description="Prices are up to date" />
          </ToastStage>
        </GalleryExample>
        <GalleryExample caption="Before anything has loaded">
          <ToastStage label="Nothing loaded example">
            <Toast
              icon={ArrowsClockwiseIcon}
              title="Reconnecting…"
              spokenTitle="Connection lost"
              description="Prices show once connected"
            />
          </ToastStage>
        </GalleryExample>
        <GalleryExample caption="Stress: long words wrap inside its width, and it grows taller">
          <ToastStage label="Long text example" size="tall">
            <Toast
              icon={WifiSlashIcon}
              title="The price server is restarting after an update. Reconnecting in 30 sec"
              description="Prices as of 12:59 PM ET on Wednesday. Supercalifragilisticexpialidocious prices may have moved since."
            />
          </ToastStage>
        </GalleryExample>
      </GalleryExamples>
    </GallerySection>
  );
}
