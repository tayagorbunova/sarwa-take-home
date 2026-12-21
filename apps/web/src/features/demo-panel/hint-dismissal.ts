import { create } from "zustand";
import { persist } from "zustand/middleware";

type HintDismissal = { isDismissed: boolean; isClosedForVisit: boolean };

const STORAGE_KEY = "demo-hint";

export const useHintDismissal = create<HintDismissal>()(
  persist((): HintDismissal => ({ isDismissed: false, isClosedForVisit: false }), {
    name: STORAGE_KEY,
    partialize: (dismissal) => ({ isDismissed: dismissal.isDismissed }),
  }),
);

export function dismissHint() {
  useHintDismissal.setState({ isDismissed: true });
}

export function closeHintForVisit() {
  useHintDismissal.setState({ isClosedForVisit: true });
}
