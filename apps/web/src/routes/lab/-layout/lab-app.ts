import { createContext, use } from "react";

export type LabApp = "/lab/layout" | "/lab/candles" | "/lab/connection" | "/lab/demo-panel";

export const LabAppContext = createContext<LabApp>("/lab/layout");

export function useLabApp() {
  return use(LabAppContext);
}
