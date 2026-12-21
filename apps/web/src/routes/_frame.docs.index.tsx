import { createFileRoute, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/_frame/docs/")({
  beforeLoad: () => {
    redirect({ to: "/docs/$doc", params: { doc: "product" }, replace: true, throw: true });
  },
});
