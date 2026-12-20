import { createFileRoute } from "@tanstack/react-router";
import { ComponentsPage } from "./-components/components-page.tsx";

export const Route = createFileRoute("/_frame/components")({ component: ComponentsPage });
