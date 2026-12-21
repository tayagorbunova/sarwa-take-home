import { API_PREFIX } from "@sarwa-take-home/contracts";
import type { StartOptions } from "msw/browser";
import { HttpNetworkFrame } from "msw/experimental";

type UnhandledFrameCallback = Extract<
  StartOptions["onUnhandledFrame"],
  (...args: never[]) => unknown
>;

export const failUnansweredApiCalls: UnhandledFrameCallback = ({ frame, defaults }) => {
  if (
    frame instanceof HttpNetworkFrame &&
    !new URL(frame.data.request.url).pathname.startsWith(API_PREFIX)
  ) {
    return;
  }

  defaults.error();
  throw new Error("The test has no handler for this request");
};
