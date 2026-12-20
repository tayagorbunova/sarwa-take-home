import { Outlet } from "@tanstack/react-router";
import { type ReactNode, useEffect } from "react";
import { defineVersion, type Version } from "@/routes/lab/-switcher/controls.ts";
import { LabPage } from "@/routes/lab/-switcher/lab-page.tsx";
import { NavFrame } from "./nav-frame.tsx";
import { ListViewsState, NotFoundState, StressState } from "./states.tsx";
import "./identity-transition.css";

type MoveProps = {
  durationMs: number;
  children: ReactNode;
};

function Move({ durationMs, children }: MoveProps) {
  useEffect(() => {
    const root = document.documentElement;

    root.style.setProperty("--lab-move", `${durationMs}ms`);

    return () => {
      root.style.removeProperty("--lab-move");
    };
  }, [durationMs]);

  return children;
}

type FramedProps = {
  navWidth: number;
  moveMs: number;
  navEnd?: ReactNode;
  children: ReactNode;
};

export function Framed({ navWidth, moveMs, navEnd, children }: FramedProps) {
  return (
    <Move durationMs={moveMs}>
      <NavFrame navWidth={navWidth} end={navEnd}>
        {children}
      </NavFrame>
    </Move>
  );
}

const VERSIONS: [Version, ...Version[]] = [
  defineVersion({
    id: "left-nav",
    name: "Left nav",
    controls: {
      navWidth: {
        kind: "number",
        label: "Nav width",
        min: 12,
        max: 18,
        step: 1,
        unit: "rem",
        default: 14,
      },
      move: {
        kind: "number",
        label: "Move",
        min: 0,
        max: 800,
        step: 50,
        unit: "ms",
        default: 400,
      },
    },
    states: [
      {
        id: "app",
        name: "App",
        render: (values) => (
          <Framed navWidth={values.navWidth} moveMs={values.move}>
            <Outlet />
          </Framed>
        ),
      },
      {
        id: "lists",
        name: "List views",
        render: (values) => (
          <Framed navWidth={values.navWidth} moveMs={values.move}>
            <ListViewsState />
          </Framed>
        ),
      },
      {
        id: "not-found",
        name: "Not found",
        render: (values) => (
          <Framed navWidth={values.navWidth} moveMs={values.move}>
            <NotFoundState />
          </Framed>
        ),
      },
      {
        id: "stress",
        name: "Stress",
        render: (values) => (
          <Framed navWidth={values.navWidth} moveMs={values.move}>
            <StressState />
          </Framed>
        ),
      },
    ],
  }),
];

export function LayoutLab() {
  return <LabPage lab="layout" title="Layout and frame" versions={VERSIONS} />;
}
