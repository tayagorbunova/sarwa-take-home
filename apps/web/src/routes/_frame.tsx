import { createFileRoute } from "@tanstack/react-router";
import { SiteFrame } from "./-frame/site-frame.tsx";

export const Route = createFileRoute("/_frame")({ component: SiteFrame });
