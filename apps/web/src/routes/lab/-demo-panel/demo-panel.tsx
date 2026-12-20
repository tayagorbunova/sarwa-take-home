import { Popover } from "@base-ui/react/popover";
import { Radio } from "@base-ui/react/radio";
import { RadioGroup } from "@base-ui/react/radio-group";
import { Switch } from "@base-ui/react/switch";
import { CheckIcon } from "@phosphor-icons/react";
import { type ComponentProps, type ReactNode, useId, useRef, useState } from "react";
import { stateText } from "@/routes/lab/-market-status/clock-format.ts";
import { marketMoment } from "@/routes/lab/-market-status/market-clock.ts";
import {
  chooseHours,
  dismissHint,
  MARKET_HOURS,
  type MarketHours,
  newYorkHoursNow,
  setDropsConnection,
  setSlowsNetwork,
  useDemo,
} from "./demo-store.ts";
import styles from "./demo-panel.module.css";

type Positioner = ComponentProps<typeof Popover.Positioner>;

export type Side = NonNullable<Positioner["side"]>;

export type Align = NonNullable<Positioner["align"]>;

type DemoPopoverProps = {
  triggerClassName: string | undefined;
  triggerLabel?: string;
  side: Side;
  align: Align;
  hintSide: Side;
  showsHint: boolean;
  children: ReactNode;
};

type ToggleProps = {
  label: string;
  detail: string;
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
};

const QUIET_TEXT = {
  Overnight: "It’s overnight, so prices barely move.",
  "Pre-market": "It’s before the open, so prices barely move.",
  "After hours": "It’s after the close, so prices barely move.",
  Closed: "The market is closed right now.",
} as const;

const PANEL_OFFSET = 8;

const HINT_OFFSET = 10;

function hoursDetail(hours: MarketHours) {
  if (hours !== "Follow New York time") {
    return null;
  }

  return `${stateText(marketMoment(Date.now()))} now`;
}

function HoursChoice() {
  const demo = useDemo();
  const labelId = useId();

  return (
    <div className={styles.group}>
      <p id={labelId} className={styles.groupLabel}>
        Market hours
      </p>
      <RadioGroup<MarketHours>
        aria-labelledby={labelId}
        value={demo.hours}
        onValueChange={chooseHours}
        className={styles.hours}
      >
        {MARKET_HOURS.map((hours) => (
          <Radio.Root<MarketHours> key={hours} value={hours} className={styles.hour}>
            <span className={styles.hourText}>
              <span>{hours}</span>
              {hoursDetail(hours) && <span className={styles.detail}>{hoursDetail(hours)}</span>}
            </span>
            <Radio.Indicator className={styles.check}>
              <CheckIcon aria-hidden="true" />
            </Radio.Indicator>
          </Radio.Root>
        ))}
      </RadioGroup>
    </div>
  );
}

function Toggle({ label, detail, checked, onCheckedChange }: ToggleProps) {
  return (
    <label className={styles.toggle}>
      <span className={styles.toggleText}>
        <span>{label}</span>
        <span className={styles.detail}>{detail}</span>
      </span>
      <Switch.Root checked={checked} onCheckedChange={onCheckedChange} className={styles.switch}>
        <Switch.Thumb className={styles.thumb} />
      </Switch.Root>
    </label>
  );
}

function ConnectionChoice() {
  const demo = useDemo();

  return (
    <div className={styles.group}>
      <p className={styles.groupLabel}>Connection</p>
      <Toggle
        label="Drop connection"
        detail="Stays down until you turn it off"
        checked={demo.dropsConnection}
        onCheckedChange={setDropsConnection}
      />
      <Toggle
        label="Slow network"
        detail="Prices arrive about 8 sec late"
        checked={demo.slowsNetwork}
        onCheckedChange={setSlowsNetwork}
      />
    </div>
  );
}

function hintText() {
  const hours = newYorkHoursNow();

  return hours === "Regular" ? null : QUIET_TEXT[hours];
}

export function DemoPopover({
  triggerClassName,
  triggerLabel,
  side,
  align,
  hintSide,
  showsHint,
  children,
}: DemoPopoverProps) {
  const demo = useDemo();
  const [isOpen, setIsOpen] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  const quiet = hintText();
  const hintOpen =
    showsHint &&
    !isOpen &&
    !demo.hintDismissed &&
    demo.hours === "Follow New York time" &&
    quiet !== null;

  function changeOpen(open: boolean) {
    setIsOpen(open);

    if (open) {
      dismissHint();
    }
  }

  function changeHintOpen(open: boolean) {
    if (!open) {
      dismissHint();
    }
  }

  return (
    <>
      <Popover.Root open={isOpen} onOpenChange={changeOpen}>
        <Popover.Trigger ref={trigger} className={triggerClassName} aria-label={triggerLabel}>
          {children}
        </Popover.Trigger>
        <Popover.Portal>
          <Popover.Positioner
            side={side}
            align={align}
            sideOffset={PANEL_OFFSET}
            positionMethod="fixed"
            className={styles.positioner}
          >
            <Popover.Popup className={styles.panel}>
              <div className={styles.head}>
                <Popover.Title className={styles.title}>Demo</Popover.Title>
                <Popover.Description className={styles.description}>
                  Changes only what this browser shows
                </Popover.Description>
              </div>
              <HoursChoice />
              <ConnectionChoice />
            </Popover.Popup>
          </Popover.Positioner>
        </Popover.Portal>
      </Popover.Root>

      <Popover.Root open={hintOpen} onOpenChange={changeHintOpen}>
        <Popover.Portal>
          <Popover.Positioner
            anchor={trigger}
            side={hintSide}
            align={align}
            sideOffset={HINT_OFFSET}
            positionMethod="fixed"
            className={styles.positioner}
          >
            <Popover.Popup initialFocus={false} finalFocus={false} className={styles.hint}>
              <Popover.Arrow className={styles.arrow} />
              <p>{quiet} Try other hours in the demo panel.</p>
              <Popover.Close className={styles.gotIt}>Got it</Popover.Close>
            </Popover.Popup>
          </Popover.Positioner>
        </Popover.Portal>
      </Popover.Root>
    </>
  );
}
