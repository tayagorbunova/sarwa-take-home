declare module "@tanstack/react-router" {
  interface HistoryState {
    openedFromList?: true;
  }
}

export const OPENED_FROM_LIST = { openedFromList: true } as const;
