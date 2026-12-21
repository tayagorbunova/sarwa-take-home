import { ArrowsClockwiseIcon, CheckIcon, StarIcon, WifiSlashIcon } from "@phosphor-icons/react";
import { useEffect } from "react";
import { Button } from "@/ui/button/button.tsx";
import { Toast, useActionToast } from "@/ui/toast/toast.tsx";
import { GalleryExample, GalleryExamples, GallerySection } from "./gallery-section.tsx";
import { ToastStage } from "./toast-stage.tsx";

type UndoExampleProps = {
  name: string;
};

function doNothing() {}

function UndoExample({ name }: UndoExampleProps) {
  const showActionToast = useActionToast();

  function show() {
    showActionToast({
      icon: StarIcon,
      title: "Removed from watchlist",
      description: name,
      actionLabel: "Undo",
      onAction: doNothing,
    });
  }

  useEffect(show, [show]);

  return <Button onClick={show}>Show again</Button>;
}

export function ToastSection() {
  return (
    <GallerySection
      title="Toast"
      description="A small message that floats in the top end corner, or centred at the top on phones. A toast that shows a state stays until the code that showed it takes it away, and new text updates it in place. A toast with an action, such as Undo, closes on its own after 10 seconds, waits while it's hovered or focused, and closes on Escape; a newer one replaces it. Screen readers hear a toast once when it appears and again when its words change, and F6 moves keyboard focus into it. A title that changes every second, like a countdown, gets a steady spoken title instead. Each box below stands for the corner of a screen."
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
        <GalleryExample caption="With an action. It closes after 10 seconds.">
          <ToastStage label="Undo example" size="tall">
            <UndoExample name="Apple" />
          </ToastStage>
        </GalleryExample>
        <GalleryExample caption="Stress: a long name under an action">
          <ToastStage label="Long undo example" size="tall">
            <UndoExample name="Berkshire Hathaway Inc. Class B Common Stock, New York Stock Exchange" />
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
