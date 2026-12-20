import { m } from "@/paraglide/messages.js";
import styles from "./app-page.module.css";

export function AppPage() {
  return (
    <div className={styles.page}>
      <h1 className={styles.title}>{m.stocks_title()}</h1>
    </div>
  );
}
