import { Outlet } from "@tanstack/react-router";
import { useEffect } from "react";
import { APPROVED_CANDLES, CandleSettingsContext } from "@/routes/lab/-candles/candle-choice.ts";
import { LabAppContext } from "@/routes/lab/-layout/lab-app.ts";
import { Framed } from "@/routes/lab/-layout/layout-lab.tsx";
import { defineVersion, type Version } from "@/routes/lab/-switcher/controls.ts";
import { LabPage } from "@/routes/lab/-switcher/lab-page.tsx";
import {
  type ConnectionLook,
  GreysFrozenPricesContext,
  FILLS,
  AS_OF_TEXTS,
  RECONNECTING_TEXTS,
  TEXT_SIZES,
  TOAST_PLACES,
} from "./connection-look.ts";
import {
  CONNECTION_CHOICES,
  type ConnectionChoice,
  chooseConnection,
  OPENINGS,
  type Opening,
  startConnection,
  stopConnection,
  useConnection,
} from "./connection-store.ts";
import { Toast } from "./toast.tsx";

const NAV_WIDTH = 14;

const MOVE_MS = 400;

const SITUATION = {
  connection: {
    kind: "choice",
    label: "Connection",
    options: CONNECTION_CHOICES,
    default: "reconnecting",
  },
  opening: {
    kind: "choice",
    label: "App opened",
    options: OPENINGS,
    default: "before the drop",
  },
} as const;

const BACK_MESSAGE = {
  kind: "number",
  label: "Back online shows",
  min: 1000,
  max: 6000,
  step: 500,
  unit: "ms",
  default: 3000,
} as const;

const GREY_PRICES = {
  kind: "choice",
  label: "Frozen prices",
  options: ["grey", "as they are"],
  default: "grey",
} as const;

type ConnectionAppProps = {
  opening: Opening;
  choice: ConnectionChoice;
  backMs: number;
  look: ConnectionLook;
};

function ConnectionApp({ opening, choice, backMs, look }: ConnectionAppProps) {
  const connection = useConnection();

  useEffect(() => {
    startConnection(opening);

    return stopConnection;
  }, [opening]);

  useEffect(() => {
    chooseConnection(choice, backMs);
  }, [choice, backMs]);

  return (
    <LabAppContext value="/lab/connection">
      <CandleSettingsContext value={APPROVED_CANDLES}>
        <GreysFrozenPricesContext value={look.greysFrozenPrices}>
          <Framed navWidth={NAV_WIDTH} moveMs={MOVE_MS}>
            <Outlet />
            <Toast connection={connection} {...look.toast} />
          </Framed>
        </GreysFrozenPricesContext>
      </CandleSettingsContext>
    </LabAppContext>
  );
}

const VERSIONS: [Version, ...Version[]] = [
  defineVersion({
    id: "toast",
    name: "Toast",
    controls: {
      ...SITUATION,
      fill: { kind: "choice", label: "Fill", options: FILLS, default: "soft" },
      place: { kind: "choice", label: "Place", options: TOAST_PLACES, default: "top end" },
      width: {
        kind: "number",
        label: "Width",
        min: 8,
        max: 28,
        step: 0.5,
        unit: "rem",
        default: 12,
      },
      iconGap: {
        kind: "number",
        label: "Icon gap",
        min: 0,
        max: 20,
        step: 2,
        unit: "px",
        default: 12,
      },
      textSize: { kind: "choice", label: "Text", options: TEXT_SIZES, default: "body small" },
      reconnectingText: {
        kind: "choice",
        label: "Reconnecting text",
        options: RECONNECTING_TEXTS,
        default: "Reconnecting in 15 sec",
      },
      asOfText: {
        kind: "choice",
        label: "Time text",
        options: AS_OF_TEXTS,
        default: "Prices as of 2:05 PM ET",
      },
      frozen: GREY_PRICES,
      backMs: { ...BACK_MESSAGE, default: 5000 },
    },
    states: [
      {
        id: "app",
        name: "App",
        render: (values) => (
          <ConnectionApp
            key={values.opening}
            opening={values.opening}
            choice={values.connection}
            backMs={values.backMs}
            look={{
              toast: {
                fill: values.fill,
                place: values.place,
                width: values.width,
                iconGap: values.iconGap,
                textSize: values.textSize,
                reconnectingText: values.reconnectingText,
                asOfText: values.asOfText,
              },
              greysFrozenPrices: values.frozen === "grey",
            }}
          />
        ),
      },
    ],
  }),
];

export function ConnectionLab() {
  return <LabPage lab="connection" title="Connection states" versions={VERSIONS} />;
}
