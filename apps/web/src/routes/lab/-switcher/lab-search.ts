export type LabSearch = {
  state?: string;
};

export function validateLabSearch(search: Record<string, unknown>): LabSearch {
  return typeof search.state === "string" ? { state: search.state } : {};
}
