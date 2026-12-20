import { ConnectionIcon } from "./connection-icon.tsx";
import { cssVariables } from "@/routes/lab/-switcher/css-variables.ts";
import type { AsOfText, Fill, ReconnectingText, TextSize, ToastPlace } from "./connection-look.ts";
import type { Connection } from "./connection-store.ts";
import { type AsOfStyle, connectionText } from "./connection-text.ts";
import styles from "./toast.module.css";

type ToastProps = {
  connection: Connection;
  fill: Fill;
  place: ToastPlace;
  width: number;
  iconGap: number;
  textSize: TextSize;
  reconnectingText: ReconnectingText;
  asOfText: AsOfText;
};

const AS_OF_STYLES: Record<AsOfText, AsOfStyle> = {
  "Prices as of 2:05 PM ET": "prices, minutes",
  "Prices as of 2:05:13 PM ET": "prices",
  "As of 2:05:13 PM ET": "short",
  "As of 2:05 PM ET": "minutes",
};

export function Toast({
  connection,
  fill,
  place,
  width,
  iconGap,
  textSize,
  reconnectingText,
  asOfText,
}: ToastProps) {
  const text = connectionText(connection, {
    short: reconnectingText === "Reconnecting in 15 sec",
    asOf: AS_OF_STYLES[asOfText],
  });

  if (!text) {
    return null;
  }

  return (
    <div
      className={styles.toast}
      data-fill={fill}
      data-place={place}
      data-text-size={textSize}
      style={cssVariables({ "--toast-width": `${width}rem`, "--icon-gap": `${iconGap}px` })}
    >
      <div className={styles.text}>
        <ConnectionIcon connection={connection} className={styles.icon} />
        <p>{text.headline}</p>
        <p className={styles.detail}>{text.detail}</p>
      </div>
    </div>
  );
}
