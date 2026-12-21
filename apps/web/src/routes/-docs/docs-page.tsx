import { Link } from "@tanstack/react-router";
import type { ComponentProps } from "react";
import Markdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { DirectionProvider } from "@/ui/direction-provider/direction-provider.ts";
import { DOC_NAMES, DOCS, isDocName, type DocName } from "./docs.ts";
import styles from "./docs-page.module.css";

type DocsPageProps = {
  doc: DocName;
};

function DocLink({ href = "", children }: ComponentProps<"a">) {
  if (isDocName(href)) {
    return (
      <Link to="/docs/$doc" params={{ doc: href }}>
        {children}
      </Link>
    );
  }

  return <a href={href}>{children}</a>;
}

export function DocsPage({ doc }: DocsPageProps) {
  return (
    <DirectionProvider direction="ltr">
      <div lang="en" dir="ltr" className={styles.page}>
        <nav aria-label="Documents">
          <ul role="list" className={styles.tabs}>
            {DOC_NAMES.map((name) => (
              <li key={name}>
                <Link to="/docs/$doc" params={{ doc: name }} className={styles.tab}>
                  {DOCS[name].title}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <article className={styles.prose}>
          <Markdown remarkPlugins={[remarkGfm]} components={{ a: DocLink }}>
            {DOCS[doc].markdown}
          </Markdown>
        </article>
      </div>
    </DirectionProvider>
  );
}
