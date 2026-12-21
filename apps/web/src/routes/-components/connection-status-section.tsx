import { useState } from "react";
import { ConnectionToast } from "@/features/connection-status";
import { Button } from "@/ui/button/button.tsx";
import { GalleryExample, GalleryExamples, GallerySection } from "./gallery-section.tsx";
import styles from "./connection-status-section.module.css";
import { ToastStage } from "./toast-stage.tsx";

type CountdownExampleProps = {
  label: string;
  seconds: number;
  asOf: number;
};

const SECOND_MS = 1000;

const TWO_FIVE_PM_NEW_YORK = Date.UTC(2026, 11, 18, 19, 5);

const TWELVE_FIFTY_NINE_PM_NEW_YORK = Date.UTC(2026, 11, 18, 17, 59);

function CountdownExample({ label, seconds, asOf }: CountdownExampleProps) {
  const [at, setAt] = useState(() => Date.now() + seconds * SECOND_MS);

  return (
    <div className={styles.example}>
      <ToastStage label={label}>
        <ConnectionToast
          connection={{ kind: "reconnecting", asOf, retry: { kind: "waiting", at } }}
        />
      </ToastStage>
      <Button onClick={() => setAt(Date.now() + seconds * SECOND_MS)}>Count down again</Button>
    </div>
  );
}

export function ConnectionStatusSection() {
  return (
    <GallerySection
      title="Connection status"
      description="Shows when live prices stop: while the app reconnects, while the browser is offline, and for 5 seconds once prices are back. It also shows while prices arrive 3 seconds or more behind the server's clock, and goes away once they're on time. It gives the time prices froze in New York time. While the app waits to try again, it counts down each second, and screen readers hear “Connection lost” once instead of every number. A countdown that runs late, as in a background tab, says “Reconnecting…” rather than 0 sec. Each box below stands for the corner of a screen."
    >
      <GalleryExamples layout="row">
        <GalleryExample caption="Waiting to try again, counting down from 15 sec">
          <CountdownExample label="Countdown example" seconds={15} asOf={TWO_FIVE_PM_NEW_YORK} />
        </GalleryExample>
        <GalleryExample caption="Trying again now">
          <ToastStage label="Trying example">
            <ConnectionToast
              connection={{
                kind: "reconnecting",
                asOf: TWO_FIVE_PM_NEW_YORK,
                retry: { kind: "trying" },
              }}
            />
          </ToastStage>
        </GalleryExample>
        <GalleryExample caption="Offline">
          <ToastStage label="Offline example">
            <ConnectionToast connection={{ kind: "offline", asOf: TWO_FIVE_PM_NEW_YORK }} />
          </ToastStage>
        </GalleryExample>
        <GalleryExample caption="Running late">
          <ToastStage label="Running late example">
            <ConnectionToast connection={{ kind: "late", secondsBehind: 8 }} />
          </ToastStage>
        </GalleryExample>
        <GalleryExample caption="Back online">
          <ToastStage label="Back online example">
            <ConnectionToast connection={{ kind: "back" }} />
          </ToastStage>
        </GalleryExample>
        <GalleryExample caption="Before any prices have loaded">
          <ToastStage label="Nothing loaded example">
            <ConnectionToast
              connection={{ kind: "reconnecting", asOf: undefined, retry: { kind: "trying" } }}
            />
          </ToastStage>
        </GalleryExample>
        <GalleryExample caption="Stress: the longest wait, 33 sec, and the widest time">
          <CountdownExample
            label="Longest countdown example"
            seconds={33}
            asOf={TWELVE_FIFTY_NINE_PM_NEW_YORK}
          />
        </GalleryExample>
      </GalleryExamples>
    </GallerySection>
  );
}
