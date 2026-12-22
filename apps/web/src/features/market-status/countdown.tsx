import { useCurrentSecond } from "@/market/use-current-second.ts";
import { countdownText } from "./time-left.ts";

type CountdownProps = {
  until: number;
};

export function Countdown({ until }: CountdownProps) {
  const now = useCurrentSecond();

  return <span aria-hidden="true">{countdownText(now, until)}</span>;
}
