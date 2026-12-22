import { useQuery } from "@tanstack/react-query";
import { type ComponentProps, startTransition, useId, useOptimistic } from "react";
import {
  chooseHours,
  type DemoHours,
  setDropConnection,
  setSlowNetwork,
  useDemoSettings,
} from "@/market/demo/demo-settings.ts";
import { stateText } from "@/market/state-text.ts";
import { m } from "@/paraglide/messages.js";
import { Popover } from "@/ui/popover/popover.tsx";
import { ChoiceList } from "@/ui/choice-list/choice-list.tsx";
import { Switch } from "@/ui/switch/switch.tsx";
import { dismissHint } from "./hint-dismissal.ts";
import { newYorkStatusQuery } from "./new-york-status.ts";
import styles from "./demo-panel.module.css";

type DemoPanelProps = Pick<
  ComponentProps<typeof Popover>,
  "trigger" | "side" | "align" | "positionMethod"
>;

const HOURS_LABELS: Record<DemoHours, () => string> = {
  "new-york": m.demo_hours_new_york,
  overnight: m.demo_hours_overnight,
  "pre-market": m.demo_hours_pre_market,
  regular: m.demo_hours_regular,
  "after-hours": m.demo_hours_after_hours,
  closed: m.demo_hours_closed,
};

const HOURS: readonly DemoHours[] = [
  "new-york",
  "overnight",
  "pre-market",
  "regular",
  "after-hours",
  "closed",
];

function HoursChoice() {
  const hours = useDemoSettings((settings) => settings.hours);
  const [shownHours, showHours] = useOptimistic(hours);
  const newYork = useQuery(newYorkStatusQuery).data;
  const newYorkNow =
    newYork === undefined ? undefined : m.demo_hours_now({ state: stateText(newYork) });

  function pick(next: DemoHours) {
    startTransition(async () => {
      showHours(next);

      try {
        await chooseHours(next);
      } catch (error) {
        reportError(error);
      }
    });
  }

  return (
    <ChoiceList
      label={m.demo_hours_label()}
      options={HOURS.map((value) => ({
        value,
        label: HOURS_LABELS[value](),
        description: value === "new-york" ? newYorkNow : undefined,
      }))}
      value={shownHours}
      onValueChange={pick}
    />
  );
}

function ConnectionChoice() {
  const dropConnection = useDemoSettings((settings) => settings.dropConnection);
  const slowNetwork = useDemoSettings((settings) => settings.slowNetwork);
  const labelId = useId();

  return (
    <div role="group" aria-labelledby={labelId} className={styles.group}>
      <p id={labelId} className={styles.label}>
        {m.demo_connection_label()}
      </p>
      <Switch
        label={m.demo_drop_connection()}
        description={m.demo_drop_connection_detail()}
        checked={dropConnection}
        onCheckedChange={setDropConnection}
      />
      <Switch
        label={m.demo_slow_network()}
        description={m.demo_slow_network_detail()}
        checked={slowNetwork}
        onCheckedChange={setSlowNetwork}
      />
    </div>
  );
}

export function DemoSettings() {
  return (
    <>
      <HoursChoice />
      <ConnectionChoice />
    </>
  );
}

export function dismissHintOnOpen(open: boolean) {
  if (open) {
    dismissHint();
  }
}

export function DemoPanel({ trigger, side, align, positionMethod }: DemoPanelProps) {
  return (
    <Popover
      trigger={trigger}
      title={m.demo_title()}
      description={m.demo_description()}
      closeLabel={m.demo_close()}
      side={side}
      align={align}
      positionMethod={positionMethod}
      onOpenChange={dismissHintOnOpen}
    >
      <DemoSettings />
    </Popover>
  );
}
