export type ChartSelection = {
  hovered: number | null;
  pinned: number | null;
};

export const NO_SELECTION: ChartSelection = { hovered: null, pinned: null };
