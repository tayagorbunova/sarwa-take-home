import { createFileRoute } from "@tanstack/react-router";
import { AppPage } from "./-app/app-page.tsx";

export const Route = createFileRoute("/_frame/")({ component: AppPage });
