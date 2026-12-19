import { StarIcon } from "@phosphor-icons/react";
import { toggleStar, useStarred } from "@/routes/lab/-mock/mock-watchlist.ts";
import styles from "./star-button.module.css";

type StarButtonProps = {
  symbol: string;
  name: string;
};

const ICON_SIZE = "1rem";

export function StarButton({ symbol, name }: StarButtonProps) {
  const isStarred = useStarred().has(symbol);

  return (
    <button
      type="button"
      aria-pressed={isStarred}
      aria-label={`Watch ${name}`}
      className={styles.star}
      onClick={() => toggleStar(symbol)}
    >
      <StarIcon aria-hidden="true" size={ICON_SIZE} weight="fill" />
    </button>
  );
}
