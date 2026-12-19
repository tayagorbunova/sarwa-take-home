import { createFileRoute } from "@tanstack/react-router";
import { m } from "@/paraglide/messages.js";

function Home() {
  return <h1>{m.app_title()}</h1>;
}

export const Route = createFileRoute("/")({ component: Home });
