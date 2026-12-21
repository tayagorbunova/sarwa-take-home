import { type ReactNode, useState } from "react";
import { ToastRegion } from "@/ui/toast/toast.tsx";
import styles from "./toast-stage.module.css";

type ToastStageProps = {
  label: string;
  size?: "regular" | "tall";
  children: ReactNode;
};

export function ToastStage({ label, size = "regular", children }: ToastStageProps) {
  const [stage, setStage] = useState<HTMLDivElement | null>(null);

  return (
    <>
      <div ref={setStage} className={styles.stage} data-size={size} />
      {stage && (
        <ToastRegion label={label} container={stage}>
          {children}
        </ToastRegion>
      )}
    </>
  );
}
