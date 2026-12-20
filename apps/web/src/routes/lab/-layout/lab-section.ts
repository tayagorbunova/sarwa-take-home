import { useMatchRoute } from "@tanstack/react-router";
import { useLabApp } from "./lab-app.ts";

export type LabSection = "app" | "components" | "docs";

export function useLabSection(): LabSection {
  const app = useLabApp();
  const matchRoute = useMatchRoute();

  if (matchRoute({ to: `${app}/components` })) {
    return "components";
  }

  if (matchRoute({ to: `${app}/docs` })) {
    return "docs";
  }

  return "app";
}
