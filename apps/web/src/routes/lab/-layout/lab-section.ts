import { useMatchRoute } from "@tanstack/react-router";

export type LabSection = "app" | "components" | "docs";

export function useLabSection(): LabSection {
  const matchRoute = useMatchRoute();

  if (matchRoute({ to: "/lab/layout/components" })) {
    return "components";
  }

  if (matchRoute({ to: "/lab/layout/docs" })) {
    return "docs";
  }

  return "app";
}
