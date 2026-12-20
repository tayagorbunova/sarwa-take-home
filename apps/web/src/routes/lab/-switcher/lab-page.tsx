import { useNavigate, useSearch } from "@tanstack/react-router";
import { useEffect, useEffectEvent, useState } from "react";
import { ControlsPanel } from "./controls-panel.tsx";
import type { ControlValue, Version } from "./controls.ts";
import { type Choice, FlipBar } from "./flip-bar.tsx";
import styles from "./lab-chrome.module.css";
import { type LabState, loadLab, saveLab, valuesFor } from "./lab-storage.ts";

type LabPageProps = {
  lab: string;
  title: string;
  versions: readonly [Version, ...Version[]];
};

const TYPING_ELEMENTS = new Set(["INPUT", "TEXTAREA", "SELECT"]);

const STEPS: Partial<Record<string, number>> = { ArrowRight: 1, ArrowLeft: -1 };

function isTyping(target: EventTarget | null) {
  return (
    target instanceof HTMLElement &&
    (target.isContentEditable || TYPING_ELEMENTS.has(target.tagName))
  );
}

function choiceByOffset(choices: readonly Choice[], current: string, offset: number) {
  const index = choices.findIndex((choice) => choice.id === current);

  return choices.at((index + offset) % choices.length);
}

export function LabPage({ lab, title, versions }: LabPageProps) {
  const [saved, setSaved] = useState<LabState>(() => loadLab(lab, versions));
  const [replays, setReplays] = useState(0);
  const [isBarHidden, setIsBarHidden] = useState(false);
  const [isPanelOpen, setIsPanelOpen] = useState(false);
  const search = useSearch({ strict: false });
  const navigate = useNavigate();

  const version = versions.find((candidate) => candidate.id === saved.version) ?? versions[0];
  const values = valuesFor(version, saved.tweaks);
  const state =
    version.states.find((candidate) => candidate.id === search.state) ?? version.states[0];
  const isExploring = versions.length > 1;
  const choices: readonly Choice[] = isExploring ? versions : version.states;
  const current = isExploring ? version.id : state.id;

  useEffect(() => {
    saveLab(lab, saved);
  }, [lab, saved]);

  function choose(id: string) {
    if (isExploring) {
      setSaved((previous) => ({ ...previous, version: id }));
    } else {
      void navigate({ to: ".", search: { state: id }, replace: true });
    }
  }

  const handleKey = useEffectEvent((event: KeyboardEvent) => {
    if (event.metaKey || event.ctrlKey || event.altKey || isTyping(event.target)) {
      return;
    }

    const step = STEPS[event.key];
    const target =
      step === undefined
        ? choices[Number.parseInt(event.key, 10) - 1]
        : choiceByOffset(choices, current, step);
    const key = event.key.toLowerCase();

    if (target) {
      choose(target.id);
    } else if (key === "r") {
      setReplays((count) => count + 1);
    } else if (key === "h") {
      setIsBarHidden((hidden) => !hidden);
    }
  });

  useEffect(() => {
    window.addEventListener("keydown", handleKey);

    return () => {
      window.removeEventListener("keydown", handleKey);
    };
  }, []);

  function changeValue(key: string, value: ControlValue) {
    const control = version.controls[key];

    if (!control) {
      return;
    }

    setSaved((previous) => ({
      ...previous,
      tweaks: {
        ...previous.tweaks,
        [version.id]: {
          ...previous.tweaks[version.id],
          [key]: { value, default: control.default },
        },
      },
    }));
  }

  function resetValues() {
    setSaved((previous) => ({ ...previous, tweaks: { ...previous.tweaks, [version.id]: {} } }));
  }

  const barState = isBarHidden ? "hidden" : "shown";

  const stage = (
    <div key={`${version.id}-${state.id}-${replays}`} data-bar={barState} className={styles.stage}>
      {state.render(values)}
    </div>
  );

  if (isBarHidden) {
    return (
      <>
        {stage}
        <button
          type="button"
          data-lab-chrome
          className={styles.show}
          onClick={() => setIsBarHidden(false)}
        >
          Show bar
        </button>
      </>
    );
  }

  return (
    <>
      {stage}
      <div data-lab-chrome className={styles.dock}>
        {isPanelOpen && (
          <ControlsPanel
            key={version.id}
            lab={lab}
            version={version}
            values={values}
            onChange={changeValue}
            onReset={resetValues}
          />
        )}
        <FlipBar
          title={title}
          choices={choices}
          current={current}
          isPanelOpen={isPanelOpen}
          onChoose={choose}
          onReplay={() => setReplays((count) => count + 1)}
          onTogglePanel={() => setIsPanelOpen((open) => !open)}
          onHide={() => setIsBarHidden(true)}
        />
      </div>
    </>
  );
}
