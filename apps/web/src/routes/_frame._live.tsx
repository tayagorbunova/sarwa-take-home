import { createFileRoute } from "@tanstack/react-router";
import { LiveLayout } from "./-live/live-layout.tsx";

export const Route = createFileRoute("/_frame/_live")({ component: LiveLayout });
