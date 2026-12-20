import type { Connection } from "./connection-store.ts";

const DURATION = new Intl.DurationFormat("en-US", { style: "short" });

const NEW_YORK_TIME = new Intl.DateTimeFormat("en-US", {
  timeZone: "America/New_York",
  hour: "numeric",
  minute: "2-digit",
  second: "2-digit",
});

const NEW_YORK_MINUTES = new Intl.DateTimeFormat("en-US", {
  timeZone: "America/New_York",
  hour: "numeric",
  minute: "2-digit",
});

export type AsOfStyle = "prices, minutes" | "prices" | "short" | "minutes";

export type ConnectionText = {
  headline: string;
  detail: string;
};

function seconds(count: number) {
  return DURATION.format({ seconds: count });
}

function asOfText(frozenAt: number, style: AsOfStyle) {
  if (style === "prices, minutes") {
    return `Prices as of ${NEW_YORK_MINUTES.format(frozenAt)} ET`;
  }

  if (style === "minutes") {
    return `As of ${NEW_YORK_MINUTES.format(frozenAt)} ET`;
  }

  const time = NEW_YORK_TIME.format(frozenAt);

  return style === "short" ? `As of ${time} ET` : `Prices as of ${time} ET`;
}

function frozenDetail(connection: Connection, style: AsOfStyle) {
  if (!connection.isLoaded || connection.frozenAt === null) {
    return "Prices show once connected";
  }

  return asOfText(connection.frozenAt, style);
}

export function connectionText(
  connection: Connection,
  { short = false, asOf = "prices, minutes" }: { short?: boolean; asOf?: AsOfStyle } = {},
): ConnectionText | null {
  if (connection.kind === "reconnecting") {
    const waiting = short ? "Reconnecting in" : "Connection lost. Retrying in";
    const headline =
      connection.retry.kind === "trying"
        ? "Reconnecting…"
        : `${waiting} ${seconds(connection.retry.seconds)}`;

    return { headline, detail: frozenDetail(connection, asOf) };
  }

  if (connection.kind === "offline") {
    return {
      headline: "You’re offline",
      detail: frozenDetail(connection, asOf),
    };
  }

  if (connection.kind === "late") {
    return {
      headline: "Prices are running late",
      detail: `About ${seconds(connection.behindSeconds)} behind`,
    };
  }

  if (connection.isBack) {
    return {
      headline: "Back online",
      detail: "Prices are up to date",
    };
  }

  return null;
}
