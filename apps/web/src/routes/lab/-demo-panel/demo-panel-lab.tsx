import { Outlet } from "@tanstack/react-router";
import { type ReactNode, useEffect } from "react";
import { APPROVED_CANDLES, CandleSettingsContext } from "@/routes/lab/-candles/candle-choice.ts";
import type { ToastLook } from "@/routes/lab/-connection/connection-look.ts";
import {
  chooseConnection,
  startConnection,
  stopConnection,
  useConnection,
} from "@/routes/lab/-connection/connection-store.ts";
import { Toast } from "@/routes/lab/-connection/toast.tsx";
import { LabAppContext } from "@/routes/lab/-layout/lab-app.ts";
import { Framed } from "@/routes/lab/-layout/layout-lab.tsx";
import { defineVersion, type Version } from "@/routes/lab/-switcher/controls.ts";
import { LabPage } from "@/routes/lab/-switcher/lab-page.tsx";
import { resetDemo, useDemo } from "./demo-store.ts";
import { ICONS, LABELS, NavDemo } from "./demo-triggers.tsx";

const NAV_WIDTH = 14;

const MOVE_MS = 400;

const BACK_MS = 5000;

const APPROVED_TOAST: ToastLook = {
  fill: "soft",
  place: "top end",
  width: 12,
  iconGap: 12,
  textSize: "body small",
  reconnectingText: "Reconnecting in 15 sec",
  asOfText: "Prices as of 2:05 PM ET",
};

const HINT = {
  kind: "choice",
  label: "First-visit hint",
  options: ["shown", "hidden"],
  default: "shown",
} as const;

const ICON = { kind: "choice", label: "Icon", options: ICONS, default: "sliders" } as const;

const LABEL = {
  kind: "choice",
  label: "Label",
  options: LABELS,
  default: "icon and text",
} as const;

type DemoAppProps = {
  navEnd: ReactNode;
};

function DemoApp({ navEnd }: DemoAppProps) {
  const demo = useDemo();
  const connection = useConnection();

  useEffect(() => {
    resetDemo();
    startConnection("before the drop");

    return stopConnection;
  }, []);

  useEffect(() => {
    const kind = demo.dropsConnection ? "reconnecting" : demo.slowsNetwork ? "late" : "live";

    chooseConnection(kind, BACK_MS);
  }, [demo.dropsConnection, demo.slowsNetwork]);

  return (
    <LabAppContext value="/lab/demo-panel">
      <CandleSettingsContext value={APPROVED_CANDLES}>
        <Framed navWidth={NAV_WIDTH} moveMs={MOVE_MS} navEnd={navEnd}>
          <Outlet />
          <Toast connection={connection} {...APPROVED_TOAST} />
        </Framed>
      </CandleSettingsContext>
    </LabAppContext>
  );
}

const VERSIONS: [Version, ...Version[]] = [
  defineVersion({
    id: "navigation",
    name: "Navigation",
    controls: { icon: ICON, label: LABEL, hint: HINT },
    states: [
      {
        id: "app",
        name: "App",
        render: (values) => (
          <DemoApp
            navEnd={
              <NavDemo
                icon={values.icon}
                label={values.label}
                showsHint={values.hint === "shown"}
              />
            }
          />
        ),
      },
    ],
  }),
];

export function DemoPanelLab() {
  return <LabPage lab="demo-panel" title="Demo panel" versions={VERSIONS} />;
}
