import { createFileRoute } from "@tanstack/react-router";
import { DemoPanelLab } from "./-demo-panel/demo-panel-lab.tsx";
import { validateLabSearch } from "./-switcher/lab-search.ts";

export const Route = createFileRoute("/lab/demo-panel")({
  validateSearch: validateLabSearch,
  component: DemoPanelLab,
});
