import {
  type DayStatistics,
  type MarketStatus,
  STREAM_CHANNELS,
  type StreamChannel,
  streamMessageSchema,
  type StreamRequest,
  type Trade,
} from "@sarwa-take-home/contracts";
import { timeBehindServer } from "./server-clock.ts";

const RETRY_DELAYS_MS = [1000, 2000, 4000, 8000, 16_000];

const STEADY_RETRY_DELAY_MS = 30_000;

const RETRY_SPREAD = 0.2;

const WATCHDOG_MS = 5000;

const BACK_MS = 5000;

const LATE_MS = 3000;

const SECOND_MS = 1000;

const PAUSE_AFTER_MS = 60_000;

type Retry = { kind: "trying" } | { kind: "waiting"; at: number };

export type Connection =
  | { kind: "live" }
  | { kind: "reconnecting"; asOf: number | undefined; retry: Retry }
  | { kind: "offline"; asOf: number | undefined }
  | { kind: "back" }
  | { kind: "late"; secondsBehind: number };

type PriceStreamOptions = {
  address: string;
  onTrades: (trades: Trade[]) => void;
  onDayStatistics: (statistics: DayStatistics[]) => void;
  onMarket: (market: MarketStatus) => void;
  onReconnect: () => void;
  onConnection: (connection: Connection) => void;
};

function retryDelay(attempt: number) {
  const delay = RETRY_DELAYS_MS[attempt] ?? STEADY_RETRY_DELAY_MS;

  return delay * (1 - RETRY_SPREAD / 2 + Math.random() * RETRY_SPREAD);
}

export class PriceStream {
  readonly #listeners: Omit<PriceStreamOptions, "address">;
  #address: string;
  readonly #subscribed: Record<StreamChannel, Set<string>> = {
    trades: new Set(),
    "day-statistics": new Set(),
  };
  #socket: WebSocket | undefined;
  #retry: Retry = { kind: "trying" };
  #attempt = 0;
  #hasOpened = false;
  #isPaused = false;
  #phase: "live" | "down" | "back" = "live";
  #asOf: number | undefined;
  #behind = 0;
  #retryTimer: ReturnType<typeof setTimeout> | undefined;
  #watchdogTimer: ReturnType<typeof setTimeout> | undefined;
  #backTimer: ReturnType<typeof setTimeout> | undefined;
  #pauseTimer: ReturnType<typeof setTimeout> | undefined;

  constructor({ address, ...listeners }: PriceStreamOptions) {
    this.#address = address;
    this.#listeners = listeners;
    window.addEventListener("online", this.#handleOnline);
    window.addEventListener("offline", this.#handleOffline);
    window.addEventListener("pagehide", this.#handlePageHide);
    window.addEventListener("pageshow", this.#handlePageShow);
    document.addEventListener("visibilitychange", this.#handleVisibilityChange);
    this.#handleVisibilityChange();
    this.#connect();
  }

  subscribe(channel: StreamChannel, symbols: string[]) {
    const subscribed = this.#subscribed[channel];
    const added = symbols.filter((symbol) => !subscribed.has(symbol));

    for (const symbol of added) {
      subscribed.add(symbol);
    }

    if (added.length > 0) {
      this.#send({ type: "subscribe", channel, symbols: added });
    }
  }

  unsubscribe(channel: StreamChannel, symbols: string[]) {
    const removed = symbols.filter((symbol) => this.#subscribed[channel].delete(symbol));

    if (removed.length > 0) {
      this.#send({ type: "unsubscribe", channel, symbols: removed });
    }
  }

  restart(address: string, options: { clock: "moved" | "kept" }) {
    this.#stop();
    this.#address = address;
    this.#attempt = 0;

    if (options.clock === "moved") {
      this.#hasOpened = false;
      this.#asOf = undefined;
      this.#phase = "live";
    } else if (this.#phase === "back") {
      this.#phase = "live";
    }

    if (!this.#isPaused) {
      this.#connect();
    }
  }

  close() {
    window.removeEventListener("online", this.#handleOnline);
    window.removeEventListener("offline", this.#handleOffline);
    window.removeEventListener("pagehide", this.#handlePageHide);
    window.removeEventListener("pageshow", this.#handlePageShow);
    document.removeEventListener("visibilitychange", this.#handleVisibilityChange);
    clearTimeout(this.#pauseTimer);
    this.#stop();
  }

  #stop() {
    clearTimeout(this.#retryTimer);
    clearTimeout(this.#backTimer);
    this.#closeSocket();
  }

  #connect() {
    const socket = new WebSocket(this.#address);

    socket.addEventListener("open", this.#handleOpen);
    socket.addEventListener("message", this.#handleMessage);
    socket.addEventListener("close", this.#handleLoss);
    this.#socket = socket;
    this.#retry = { kind: "trying" };
    this.#restartWatchdog();
    this.#report();
  }

  #reopen() {
    this.#isPaused = false;

    if (this.#socket !== undefined) {
      return;
    }

    this.#attempt = 0;
    this.#phase = "live";
    this.#connect();
  }

  #closeSocket() {
    const socket = this.#socket;

    if (socket === undefined) {
      return;
    }

    this.#socket = undefined;
    this.#behind = 0;
    clearTimeout(this.#watchdogTimer);
    socket.removeEventListener("open", this.#handleOpen);
    socket.removeEventListener("message", this.#handleMessage);
    socket.removeEventListener("close", this.#handleLoss);

    if (socket.readyState === WebSocket.CONNECTING) {
      socket.addEventListener("open", () => {
        socket.close();
      });
    } else {
      socket.close();
    }
  }

  #send(request: StreamRequest) {
    if (this.#socket?.readyState === WebSocket.OPEN) {
      this.#socket.send(JSON.stringify(request));
    }
  }

  #restartWatchdog() {
    clearTimeout(this.#watchdogTimer);
    this.#watchdogTimer = setTimeout(this.#handleLoss, WATCHDOG_MS);
  }

  #scheduleRetry() {
    const delay = retryDelay(this.#attempt);

    this.#attempt += 1;
    this.#retry = { kind: "waiting", at: Date.now() + delay };
    this.#retryTimer = setTimeout(this.#handleRetry, delay);
    this.#report();
  }

  #report() {
    this.#listeners.onConnection(this.#connection());
  }

  #connection(): Connection {
    const secondsBehind = this.#secondsBehind();

    if (secondsBehind !== undefined) {
      return { kind: "late", secondsBehind };
    }

    if (this.#phase !== "down") {
      return { kind: this.#phase };
    }

    if (!navigator.onLine) {
      return { kind: "offline", asOf: this.#asOf };
    }

    return { kind: "reconnecting", asOf: this.#asOf, retry: this.#retry };
  }

  #handleOpen = () => {
    clearTimeout(this.#watchdogTimer);

    for (const channel of STREAM_CHANNELS) {
      const subscribed = this.#subscribed[channel];

      if (subscribed.size > 0) {
        this.#send({ type: "subscribe", channel, symbols: [...subscribed] });
      }
    }

    if (this.#hasOpened) {
      this.#listeners.onReconnect();
    }

    if (this.#phase === "down") {
      this.#phase = "back";
      this.#backTimer = setTimeout(this.#handleBackEnd, BACK_MS);
    }

    this.#hasOpened = true;
    this.#attempt = 0;
    this.#report();
  };

  #handleMessage = (event: MessageEvent<string>) => {
    const message = streamMessageSchema.parse(JSON.parse(event.data));

    this.#restartWatchdog();

    switch (message.type) {
      case "trades":
        this.#arrive(message.time);
        this.#listeners.onTrades(message.trades);
        break;
      case "day-statistics":
        this.#arrive(message.time);
        this.#listeners.onDayStatistics(message.statistics);
        break;
      case "heartbeat":
        this.#arrive(message.time);
        break;
      case "market":
        this.#listeners.onMarket(message.market);
        break;
      case "error":
        throw new Error(`The price server refused a request: ${message.message}`);
    }
  };

  #arrive(time: number) {
    const wasBehind = this.#secondsBehind();

    this.#asOf = time;
    this.#behind = timeBehindServer(time) ?? 0;

    if (this.#secondsBehind() !== wasBehind) {
      this.#report();
    }
  }

  #secondsBehind() {
    if (this.#phase !== "live" || this.#behind < LATE_MS) {
      return undefined;
    }

    return Math.round(this.#behind / SECOND_MS);
  }

  #handleLoss = () => {
    this.#closeSocket();
    clearTimeout(this.#backTimer);
    this.#phase = this.#phase === "down" || this.#attempt > 0 ? "down" : "live";
    this.#scheduleRetry();
  };

  #handleBackEnd = () => {
    this.#phase = "live";
    this.#report();
  };

  #handleRetry = () => {
    if (navigator.onLine) {
      this.#connect();
    } else {
      this.#phase = "down";
      this.#report();
    }
  };

  #handleOnline = () => {
    if (this.#socket === undefined && !this.#isPaused) {
      clearTimeout(this.#retryTimer);
      this.#connect();
    }
  };

  #handleOffline = () => {
    if (this.#socket === undefined) {
      this.#report();
    } else {
      this.#handleLoss();
    }
  };

  #handlePageHide = () => {
    this.#stop();
  };

  #handlePageShow = (event: PageTransitionEvent) => {
    if (event.persisted) {
      this.#reopen();
    }
  };

  #handleVisibilityChange = () => {
    clearTimeout(this.#pauseTimer);

    if (document.visibilityState === "hidden") {
      this.#pauseTimer = setTimeout(this.#handlePause, PAUSE_AFTER_MS);
    } else if (this.#isPaused) {
      this.#reopen();
    }
  };

  #handlePause = () => {
    this.#isPaused = true;
    this.#stop();
  };
}
