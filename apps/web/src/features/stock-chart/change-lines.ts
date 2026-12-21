import type { Period, Quote, Session } from "@sarwa-take-home/contracts";
import { newYorkDate, weekdayName } from "@/market/clock-time.ts";
import { type PriceChange, parsePrice } from "@/market/price.ts";
import { m } from "@/paraglide/messages.js";

export type ChangeLine = {
  change: PriceChange;
  label?: string;
};

export type ChangeLines = {
  main: ChangeLine;
  extended?: ChangeLine;
};

export type PointedPrice = {
  price: string;
  from: string;
  session?: Session;
};

const PERIOD_LABELS: Readonly<Record<Period, () => string>> = {
  "1D": m.stock_chart_today,
  "1W": m.stock_chart_past_week,
  "1M": m.stock_chart_past_month,
  "3M": m.stock_chart_past_3_months,
  "1Y": m.stock_chart_past_year,
  "5Y": m.stock_chart_past_5_years,
};

const EXTENDED_SESSIONS: Readonly<Record<Exclude<Session, "regular">, () => string>> = {
  overnight: m.market_session_overnight,
  "pre-market": m.market_session_pre_market,
  "after-hours": m.market_session_after_hours,
};

function changeBetween(from: string, to: string): PriceChange {
  return { from: parsePrice(from), to: parsePrice(to) };
}

function closeLabel(date: string, now: number) {
  return date === newYorkDate(now) ? m.stock_chart_today() : weekdayName(date);
}

export function sessionLabel(session: Session | undefined) {
  return session === undefined || session === "regular" ? undefined : EXTENDED_SESSIONS[session]();
}

function sessionSinceClose(session: Session) {
  return session === "regular" ? "after-hours" : session;
}

export function dayLines(quote: Quote, now: number): ChangeLines {
  const close = quote.regularSession.close;

  if (close === null) {
    return {
      main: {
        change: changeBetween(quote.regularSession.previousClose, quote.price),
        label: m.stock_chart_today(),
      },
    };
  }

  return {
    main: {
      change: changeBetween(quote.regularSession.previousClose, close),
      label: closeLabel(quote.regularSession.date, now),
    },
    extended: {
      change: changeBetween(close, quote.price),
      label: sessionLabel(sessionSinceClose(quote.session)),
    },
  };
}

export function periodLines(period: Period, baseline: string, quote: Quote): ChangeLines {
  return { main: { change: changeBetween(baseline, quote.price), label: PERIOD_LABELS[period]() } };
}

export function pointedLines(pointed: PointedPrice): ChangeLines {
  return {
    main: {
      change: changeBetween(pointed.from, pointed.price),
      label: sessionLabel(pointed.session),
    },
  };
}
