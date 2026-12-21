import {
  API_PREFIX,
  DEMO_CLOCK_PATH,
  demoClockSchema,
  type MarketState,
} from "@sarwa-take-home/contracts";
import { create } from "zustand";

export type DemoHours = "new-york" | MarketState;

export type DemoSettings = {
  hours: DemoHours;
  clockVersion: number;
  clockOffset: number;
  dropConnection: boolean;
  slowNetwork: boolean;
};

export const useDemoSettings = create<DemoSettings>()(() => ({
  hours: "new-york",
  clockVersion: 0,
  clockOffset: 0,
  dropConnection: false,
  slowNetwork: false,
}));

let latestVersion = 0;

async function fetchClockOffset(state: MarketState) {
  const response = await fetch(`${API_PREFIX}${DEMO_CLOCK_PATH}?${new URLSearchParams({ state })}`);

  if (!response.ok) {
    throw new Error(`The demo clock failed to load with status ${response.status}`);
  }

  return demoClockSchema.parse(await response.json()).clockOffset;
}

export async function chooseHours(hours: DemoHours) {
  latestVersion += 1;
  const clockVersion = latestVersion;

  if (hours === "new-york" && useDemoSettings.getState().hours === "new-york") {
    return;
  }

  const clockOffset = hours === "new-york" ? 0 : await fetchClockOffset(hours);

  if (clockVersion === latestVersion) {
    useDemoSettings.setState({ hours, clockVersion, clockOffset });
  }
}

export function setDropConnection(dropConnection: boolean) {
  useDemoSettings.setState({ dropConnection });
}

export function setSlowNetwork(slowNetwork: boolean) {
  useDemoSettings.setState({ slowNetwork });
}
