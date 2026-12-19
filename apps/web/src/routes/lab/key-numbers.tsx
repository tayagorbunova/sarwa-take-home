import { createFileRoute } from "@tanstack/react-router";
import { KeyNumbersLab } from "./-key-numbers/key-numbers-lab.tsx";
import { validateLabSearch } from "./-switcher/lab-search.ts";

export const Route = createFileRoute("/lab/key-numbers")({
  validateSearch: validateLabSearch,
  component: KeyNumbersLab,
});
