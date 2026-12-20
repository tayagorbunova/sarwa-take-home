import {
  API_PREFIX,
  type MarketStatus,
  type Quote,
  STREAM_PATH,
  type StreamMessage,
  type StreamRequest,
} from "@sarwa-take-home/contracts";

const RETRY_DELAYS_MS = [1000, 2000, 4000, 8000, 16_000];

const STEADY_RETRY_DELAY_MS = 30_000;

const RETRY_SPREAD = 0.2;

type PriceStreamListeners = {
  onQuotes: (quotes: Quote[]) => void;
  onMarket: (market: MarketStatus) => void;
  onReconnect: () => void;
};

function retryDelay(attempt: number) {
  const delay = RETRY_DELAYS_MS[attempt] ?? STEADY_RETRY_DELAY_MS;

  return delay * (1 - RETRY_SPREAD / 2 + Math.random() * RETRY_SPREAD);
}

export class PriceStream {
  readonly #listeners: PriceStreamListeners;
  readonly #watched = new Set<string>();
  #socket: WebSocket;
  #attempt = 0;
  #hasOpened = false;
  #retryTimer: ReturnType<typeof setTimeout> | undefined;

  constructor(listeners: PriceStreamListeners) {
    this.#listeners = listeners;
    this.#socket = this.#connect();
  }

  subscribe(symbols: string[]) {
    const added = symbols.filter((symbol) => !this.#watched.has(symbol));

    for (const symbol of added) {
      this.#watched.add(symbol);
    }

    if (added.length > 0) {
      this.#send({ type: "subscribe", symbols: added });
    }
  }

  close() {
    const socket = this.#socket;

    clearTimeout(this.#retryTimer);
    socket.removeEventListener("open", this.#handleOpen);
    socket.removeEventListener("message", this.#handleMessage);
    socket.removeEventListener("close", this.#handleClose);

    if (socket.readyState === WebSocket.CONNECTING) {
      socket.addEventListener("open", () => {
        socket.close();
      });
    } else {
      socket.close();
    }
  }

  #connect() {
    const socket = new WebSocket(`${API_PREFIX}${STREAM_PATH}`);

    socket.addEventListener("open", this.#handleOpen);
    socket.addEventListener("message", this.#handleMessage);
    socket.addEventListener("close", this.#handleClose);

    return socket;
  }

  #send(request: StreamRequest) {
    if (this.#socket.readyState === WebSocket.OPEN) {
      this.#socket.send(JSON.stringify(request));
    }
  }

  #handleOpen = () => {
    if (this.#watched.size > 0) {
      this.#send({ type: "subscribe", symbols: [...this.#watched] });
    }

    if (this.#hasOpened) {
      this.#listeners.onReconnect();
    }

    this.#hasOpened = true;
    this.#attempt = 0;
  };

  #handleMessage = (event: MessageEvent<string>) => {
    const message = JSON.parse(event.data) as StreamMessage;

    switch (message.type) {
      case "quotes":
        this.#listeners.onQuotes(message.quotes);
        break;
      case "market":
        this.#listeners.onMarket(message.market);
        break;
      case "error":
        throw new Error(`The price server refused a request: ${message.message}`);
    }
  };

  #handleClose = () => {
    this.#retryTimer = setTimeout(() => {
      this.#socket = this.#connect();
    }, retryDelay(this.#attempt));
    this.#attempt += 1;
  };
}
