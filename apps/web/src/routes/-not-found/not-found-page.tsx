import { createLink } from "@tanstack/react-router";
import { m } from "@/paraglide/messages.js";
import { useHeadingFocus } from "@/shared/use-heading-focus.ts";
import { BackLink } from "@/ui/back-link/back-link.tsx";
import styles from "./not-found-page.module.css";

const StocksLink = createLink(BackLink);

export function NotFoundPage() {
  const { headingRef } = useHeadingFocus();

  return (
    <article className={styles.page}>
      <div className={styles.back}>
        <StocksLink to="/">{m.stocks_title()}</StocksLink>
      </div>
      <div className={styles.message}>
        <h1 ref={headingRef} tabIndex={-1} className={styles.title}>
          {m.page_not_found()}
        </h1>
        <p className={styles.detail}>{m.page_not_found_detail()}</p>
      </div>
    </article>
  );
}
