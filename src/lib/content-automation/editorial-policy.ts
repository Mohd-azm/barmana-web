/** Owner-approved daily article slots; language zones remain IANA identifiers. */
export const editorialClocks = ["08:00", "12:00", "16:00", "20:00"] as const;
export const editorialPreflightMinutes = { min: 1, max: 15 } as const;

export function isEditorialClock(clock: string) {
  return editorialClocks.some((candidate) => candidate === clock);
}
