import { useSyncExternalStore } from "react";
import { MOMENT_CLOCKS } from "@/routes/lab/-market-status/market-clock.ts";
import {
  freezeMockMarket,
  resumeMockMarket,
  thawMockMarket,
} from "@/routes/lab/-mock/mock-market.ts";

export const CONNECTION_CHOICES = ["live", "reconnecting", "offline", "late"] as const;

export type ConnectionChoice = (typeof CONNECTION_CHOICES)[number];

export const OPENINGS = ["before the drop", "during the drop"] as const;

export type Opening = (typeof OPENINGS)[number];

export type Retry = { kind: "trying" } | { kind: "waiting"; seconds: number };

export type Connection = {
  kind: ConnectionChoice;
  isLoaded: boolean;
  frozenAt: number | null;
  retry: Retry;
  behindSeconds: number;
  isBack: boolean;
};

const RETRY_DELAYS = [1, 2, 4, 8, 16, 30];

const TRYING_MS = 1500;

const LOAD_MS = 800;

const BEHIND_SECONDS = 8;

const SECOND_MS = 1000;

const LAB_START = MOMENT_CLOCKS["regular hours"];

const openedAt = Date.now();

const INITIAL: Connection = {
  kind: "live",
  isLoaded: true,
  frozenAt: null,
  retry: { kind: "trying" },
  behindSeconds: BEHIND_SECONDS,
  isBack: false,
};

const listeners = new Set<() => void>();

let connection = INITIAL;

let attempt = 0;

let retryTimer: number | undefined;

let backTimer: number | undefined;

let loadTimer: number | undefined;

export function labNow() {
  return LAB_START + Date.now() - openedAt;
}

function update(change: Partial<Connection>) {
  connection = { ...connection, ...change };

  for (const listener of listeners) {
    listener();
  }
}

function isDown(kind: ConnectionChoice) {
  return kind === "reconnecting" || kind === "offline";
}

function startTrying() {
  window.clearTimeout(retryTimer);
  update({ retry: { kind: "trying" } });
  retryTimer = window.setTimeout(() => {
    const delay = RETRY_DELAYS[Math.min(attempt, RETRY_DELAYS.length - 1)] ?? 1;
    attempt += 1;
    countDown(delay);
  }, TRYING_MS);
}

function countDown(seconds: number) {
  if (seconds === 0) {
    startTrying();
    return;
  }

  update({ retry: { kind: "waiting", seconds } });
  retryTimer = window.setTimeout(() => countDown(seconds - 1), SECOND_MS);
}

function clearTimers() {
  window.clearTimeout(retryTimer);
  window.clearTimeout(backTimer);
  window.clearTimeout(loadTimer);
}

export function startConnection(opening: Opening) {
  clearTimers();
  connection = { ...INITIAL, isLoaded: opening === "before the drop" };
}

export function stopConnection() {
  clearTimers();
  thawMockMarket();
  connection = INITIAL;
}

export function chooseConnection(kind: ConnectionChoice, backMs: number) {
  const wasDown = isDown(connection.kind);

  window.clearTimeout(retryTimer);

  if (isDown(kind)) {
    window.clearTimeout(backTimer);
    freezeMockMarket();
    update({ kind, isBack: false, frozenAt: wasDown ? connection.frozenAt : labNow() });

    if (kind === "reconnecting") {
      attempt = 0;
      startTrying();
    }

    return;
  }

  resumeMockMarket();
  update({ kind, frozenAt: null });

  if (!connection.isLoaded) {
    loadTimer = window.setTimeout(() => update({ isLoaded: true }), LOAD_MS);
  }

  if (wasDown) {
    update({ isBack: true });
    backTimer = window.setTimeout(() => update({ isBack: false }), backMs);
  }
}

function subscribe(listener: () => void) {
  listeners.add(listener);

  return () => {
    listeners.delete(listener);
  };
}

export function useConnection() {
  return useSyncExternalStore(subscribe, () => connection);
}
