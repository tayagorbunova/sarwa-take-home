import { createFileRoute } from "@tanstack/react-router";
import { NotFoundPage } from "./-not-found/not-found-page.tsx";

export const Route = createFileRoute("/_frame/$")({ component: NotFoundPage });
