import { afterEach, vi } from "vitest";
import { cleanup } from "vitest-browser-react";
import type * as Zustand from "zustand";

const colorScheme = document.createElement("meta");
colorScheme.name = "color-scheme";
colorScheme.content = "light dark";
document.head.append(colorScheme);

const storeResets = vi.hoisted(() => new Set<() => void>());

vi.mock("zustand", async (importOriginal) => {
  const zustand = await importOriginal<typeof Zustand>();

  function createAndRemember<T>(stateCreator: Zustand.StateCreator<T, [], []>) {
    const store = zustand.create(stateCreator);
    const initialState = store.getInitialState();

    storeResets.add(() => {
      store.setState(initialState, true);
    });

    return store;
  }

  const create = (<T>(stateCreator?: Zustand.StateCreator<T, [], []>) =>
    stateCreator === undefined
      ? createAndRemember
      : createAndRemember(stateCreator)) as typeof Zustand.create;

  return { ...zustand, create };
});

afterEach(async () => {
  await cleanup();

  for (const reset of storeResets) {
    reset();
  }
});
