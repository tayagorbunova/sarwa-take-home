import { CaretLeftIcon } from "@phosphor-icons/react";
import { Link, useLocation, useRouter } from "@tanstack/react-router";
import type { MouseEvent } from "react";
import styles from "./back-link.module.css";
import { useLabApp } from "./lab-app.ts";

const ICON_SIZE = "1.25rem";

function isPlainClick(event: MouseEvent) {
  return event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey;
}

export function BackLink() {
  const app = useLabApp();
  const router = useRouter();
  const openedFromList = useLocation({ select: (location) => location.state.openedFromList });

  function handleClick(event: MouseEvent<HTMLAnchorElement>) {
    if (!openedFromList || !isPlainClick(event)) {
      return;
    }

    event.preventDefault();
    router.history.back();
  }

  return (
    <Link
      to={app}
      search={{}}
      activeOptions={{ exact: true, includeSearch: false }}
      className={styles.link}
      onClick={handleClick}
    >
      <CaretLeftIcon aria-hidden="true" size={ICON_SIZE} className={styles.icon} />
      Stocks
    </Link>
  );
}
