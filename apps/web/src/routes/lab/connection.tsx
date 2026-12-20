import { createFileRoute } from "@tanstack/react-router";
import { ConnectionLab } from "./-connection/connection-lab.tsx";
import { validateLabSearch } from "./-switcher/lab-search.ts";

export const Route = createFileRoute("/lab/connection")({
  validateSearch: validateLabSearch,
  component: ConnectionLab,
});
