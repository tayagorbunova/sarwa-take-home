import styles from "./lab-chrome.module.css";

export type Choice = {
  id: string;
  name: string;
};

type FlipBarProps = {
  title: string;
  choices: readonly Choice[];
  current: string;
  isPanelOpen: boolean;
  onChoose: (id: string) => void;
  onReplay: () => void;
  onTogglePanel: () => void;
  onHide: () => void;
};

export function FlipBar({
  title,
  choices,
  current,
  isPanelOpen,
  onChoose,
  onReplay,
  onTogglePanel,
  onHide,
}: FlipBarProps) {
  return (
    <div role="toolbar" aria-label="Lab" className={styles.bar}>
      <span className={styles.title}>{title}</span>

      {choices.map((choice, index) => (
        <button
          key={choice.id}
          type="button"
          aria-pressed={choice.id === current}
          className={styles.button}
          onClick={() => onChoose(choice.id)}
        >
          {index + 1} {choice.name}
        </button>
      ))}

      <span aria-hidden="true" className={styles.divider} />

      <button type="button" className={styles.button} onClick={onReplay}>
        Replay
      </button>
      <button
        type="button"
        aria-expanded={isPanelOpen}
        className={styles.button}
        onClick={onTogglePanel}
      >
        Controls
      </button>
      <button type="button" className={styles.button} onClick={onHide}>
        Hide
      </button>
    </div>
  );
}
