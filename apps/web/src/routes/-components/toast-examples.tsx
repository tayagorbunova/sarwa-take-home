import { StarIcon, WifiSlashIcon } from "@phosphor-icons/react";
import { useEffect, useState } from "react";
import { Button } from "@/ui/button/button.tsx";
import { Toast, useActionToast } from "@/ui/toast/toast.tsx";
import { GalleryExample, GalleryExamples } from "./gallery.tsx";
import { ToastStage } from "./toast-stage.tsx";

function UndoExample() {
  const showActionToast = useActionToast();
  const [isClosed, setIsClosed] = useState(false);

  useEffect(() => {
    if (isClosed) {
      return;
    }

    showActionToast({
      icon: StarIcon,
      title: "Removed from watchlist",
      description: "Apple",
      actionLabel: "Undo",
      onAction: () => setIsClosed(true),
      staysOpen: true,
    });
  }, [isClosed, showActionToast]);

  return isClosed && <Button onClick={() => setIsClosed(false)}>Show again</Button>;
}

export function ToastExamples() {
  return (
    <GalleryExamples layout="grid">
      <GalleryExample caption="Default">
        <ToastStage label="State example">
          <Toast
            icon={WifiSlashIcon}
            title="You’re offline"
            description="Prices as of 2:05 PM ET"
          />
        </ToastStage>
      </GalleryExample>
      <GalleryExample caption="With an action">
        <ToastStage label="Action example">
          <UndoExample />
        </ToastStage>
      </GalleryExample>
    </GalleryExamples>
  );
}
