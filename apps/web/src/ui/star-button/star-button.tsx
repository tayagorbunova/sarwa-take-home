import { Toggle } from "@base-ui/react/toggle";
import { StarIcon } from "@phosphor-icons/react";
import styles from "./star-button.module.css";

type StarButtonProps = {
  label: string;
  isStarred: boolean;
  onStar: () => void;
  onUnstar: () => void;
  disabled?: boolean;
};

export const STAR_GROUP_CLASS = styles.group;

export const STAR_AFTER_TEXT_CLASS = styles.afterText;

export function StarButton({
  label,
  isStarred,
  onStar,
  onUnstar,
  disabled = false,
}: StarButtonProps) {
  function changeStarred(isPressed: boolean) {
    if (isPressed) {
      onStar();
    } else {
      onUnstar();
    }
  }

  const weight = isStarred ? "fill" : "bold";

  return (
    <Toggle
      aria-label={label}
      pressed={isStarred}
      onPressedChange={changeStarred}
      disabled={disabled}
      className={styles.star}
    >
      <StarIcon aria-hidden="true" weight={weight} className={styles.icon} />
    </Toggle>
  );
}
