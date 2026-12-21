import { ArrowsClockwiseIcon, CheckIcon, ClockIcon, WifiSlashIcon } from "@phosphor-icons/react";
import { clockTime, NEW_YORK } from "@/market/clock-time.ts";
import type { Connection } from "@/market/price-stream.ts";
import { m } from "@/paraglide/messages.js";
import { Toast } from "@/ui/toast/toast.tsx";
import { useSecondsLeft } from "./use-seconds-left.ts";
import { INTL_LOCALE } from "@/shared/intl-locale.ts";

type ConnectionToastProps = {
  connection: Connection;
};

const DURATION = new Intl.DurationFormat(INTL_LOCALE, { style: "short" });

function retryAt(connection: Connection) {
  if (connection.kind !== "reconnecting" || connection.retry.kind !== "waiting") {
    return undefined;
  }

  return connection.retry.at;
}

function reconnectingText(secondsLeft: number | undefined) {
  if (secondsLeft === undefined || secondsLeft <= 0) {
    return m.connection_reconnecting();
  }

  return m.connection_reconnecting_in({ duration: DURATION.format({ seconds: secondsLeft }) });
}

function asOfText(asOf: number | undefined) {
  if (asOf === undefined) {
    return m.connection_prices_once_connected();
  }

  return m.connection_prices_as_of({ time: clockTime(NEW_YORK, asOf) });
}

export function ConnectionToast({ connection }: ConnectionToastProps) {
  const secondsLeft = useSecondsLeft(retryAt(connection));

  if (connection.kind === "live") {
    return null;
  }

  if (connection.kind === "reconnecting") {
    return (
      <Toast
        icon={ArrowsClockwiseIcon}
        title={reconnectingText(secondsLeft)}
        spokenTitle={m.connection_lost()}
        description={asOfText(connection.asOf)}
      />
    );
  }

  if (connection.kind === "offline") {
    return (
      <Toast
        icon={WifiSlashIcon}
        title={m.connection_offline()}
        description={asOfText(connection.asOf)}
      />
    );
  }

  if (connection.kind === "late") {
    return (
      <Toast
        icon={ClockIcon}
        title={m.connection_running_late()}
        description={m.connection_behind({
          duration: DURATION.format({ seconds: connection.secondsBehind }),
        })}
      />
    );
  }

  return (
    <Toast icon={CheckIcon} title={m.connection_back()} description={m.connection_up_to_date()} />
  );
}
