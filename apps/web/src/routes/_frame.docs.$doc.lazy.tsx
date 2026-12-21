import { createLazyFileRoute, useParams } from "@tanstack/react-router";
import { isDocName } from "./-docs/docs.ts";
import { DocsPage } from "./-docs/docs-page.tsx";
import { NotFoundPage } from "./-not-found/not-found-page.tsx";

function DocRoute() {
  const { doc } = useParams({ from: "/_frame/docs/$doc" });

  if (!isDocName(doc)) {
    return <NotFoundPage />;
  }

  return <DocsPage doc={doc} />;
}

export const Route = createLazyFileRoute("/_frame/docs/$doc")({ component: DocRoute });
