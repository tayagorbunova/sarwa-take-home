import {
  API_PREFIX,
  DEMO_CLOCK_PATH,
  type DemoClock,
  type MarketState,
} from "@sarwa-take-home/contracts";
import { create } from "zustand";

export type DemoHours = "new-york" | MarketState;

export type DemoSettings = {
  hours: DemoHours;
  choice: number;
  clockOffset: number;
  dropConnection: boolean;
  slowNetwork: boolean;
};

export const useDemoSettings = create<DemoSettings>()(() => ({
  hours: "new-york",
  choice: 0,
  clockOffset: 0,
  dropConnection: false,
  slowNetwork: false,
}));

let latestChoice = 0;

async function fetchClockOffset(state: MarketState) {
  const response = await fetch(`${API_PREFIX}${DEMO_CLOCK_PATH}?${new URLSearchParams({ state })}`);

  if (!response.ok) {
    throw new Error(`The demo clock failed to load with status ${response.status}`);
  }

  const demoClock = (await response.json()) as DemoClock;

  return demoClock.clockOffset;
}

export async function chooseHours(hours: DemoHours) {
  latestChoice += 1;
  const choice = latestChoice;

  if (hours === "new-york" && useDemoSettings.getState().hours === "new-york") {
    return;
  }

  const clockOffset = hours === "new-york" ? 0 : await fetchClockOffset(hours);

  if (choice === latestChoice) {
    useDemoSettings.setState({ hours, choice, clockOffset });
  }
}

export function setDropConnection(dropConnection: boolean) {
  useDemoSettings.setState({ dropConnection });
}

export function setSlowNetwork(slowNetwork: boolean) {
  useDemoSettings.setState({ slowNetwork });
}
