import { Toggle } from "@base-ui/react/toggle";
import { StarIcon } from "@phosphor-icons/react";
import styles from "./star-button.module.css";

type StarButtonProps = {
  label: string;
  isStarred: boolean;
  onStar: () => void;
  onUnstar: () => void;
};

export const STAR_GROUP_CLASS = styles.group;

export function StarButton({ label, isStarred, onStar, onUnstar }: StarButtonProps) {
  function changeStarred(isPressed: boolean) {
    if (isPressed) {
      onStar();
    } else {
      onUnstar();
    }
  }

  return (
    <Toggle
      aria-label={label}
      pressed={isStarred}
      onPressedChange={changeStarred}
      className={styles.star}
    >
      <StarIcon aria-hidden="true" weight="fill" className={styles.icon} />
    </Toggle>
  );
}
