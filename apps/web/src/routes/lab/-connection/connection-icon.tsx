import { ArrowsClockwiseIcon, CheckIcon, ClockIcon, WifiSlashIcon } from "@phosphor-icons/react";
import type { Connection } from "./connection-store.ts";

type ConnectionIconProps = {
  connection: Connection;
  className?: string;
};

export function ConnectionIcon({ connection, className }: ConnectionIconProps) {
  if (connection.kind === "offline") {
    return <WifiSlashIcon aria-hidden="true" className={className} />;
  }

  if (connection.kind === "reconnecting") {
    return <ArrowsClockwiseIcon aria-hidden="true" className={className} />;
  }

  if (connection.kind === "late") {
    return <ClockIcon aria-hidden="true" className={className} />;
  }

  return <CheckIcon aria-hidden="true" className={className} />;
}
