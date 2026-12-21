import { createLazyFileRoute } from "@tanstack/react-router";
import { ComponentsPage } from "./-components/components-page.tsx";

export const Route = createLazyFileRoute("/_frame/components")({ component: ComponentsPage });
