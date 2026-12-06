export const CALENDAR_START_HOUR = 6;
export const CALENDAR_END_HOUR = 24;
export const HOUR_HEIGHT_PX = 64;

export interface PositionedCalendarItem<T> {
  item: T;
  startMinutes: number;
  endMinutes: number;
  topPx: number;
  heightPx: number;
  column: number;
  totalColumns: number;
}

/** Parse HH:mm minutes from an ISO/local datetime string; returns null if date-only. */
export function parseMinutesOfDay(iso: string | null | undefined): number | null {
  if (!iso) return null;
  const match = iso.match(/T(\d{2}):(\d{2})/);
  if (!match) return null;
  return Number(match[1]) * 60 + Number(match[2]);
}

/** Format minutes since midnight as HH:mm. */
export function formatMinutesAsHHmm(totalMinutes: number): string {
  const clamped = Math.max(0, Math.min(23 * 60 + 59, Math.round(totalMinutes)));
  const hh = String(Math.floor(clamped / 60)).padStart(2, "0");
  const mm = String(clamped % 60).padStart(2, "0");
  return `${hh}:${mm}`;
}

/**
 * Compute 15-minute snapped start minutes from cursor Y, column top, and grab offset
 * so the dropped block aligns with the top edge of the translucent drag preview.
 */
export function computeSnappedDropMinutes(
  clientY: number,
  columnTop: number,
  grabOffsetY: number,
  durationMinutes = 60
): number {
  const previewTopPx = Math.max(0, clientY - columnTop - grabOffsetY);
  const rawMinutes = CALENDAR_START_HOUR * 60 + (previewTopPx / HOUR_HEIGHT_PX) * 60;
  const snapped = Math.round(rawMinutes / 15) * 15;
  const minStart = CALENDAR_START_HOUR * 60;
  const maxStart = Math.max(minStart, CALENDAR_END_HOUR * 60 - Math.max(15, durationMinutes));
  return Math.max(minStart, Math.min(maxStart, snapped));
}

/**
 * Lay out time-grid items for a single day column with proportional top/height
 * and side-by-side columns when events overlap.
 */
export function layoutDayItems<
  T extends { startAt: string; endAt: string }
>(items: T[]): Array<PositionedCalendarItem<T>> {
  const minGrid = CALENDAR_START_HOUR * 60;
  const maxGrid = CALENDAR_END_HOUR * 60;

  const normalized = items
    .map((item) => {
      const rawStart = parseMinutesOfDay(item.startAt) ?? 9 * 60;
      const rawEnd = parseMinutesOfDay(item.endAt) ?? rawStart + 60;
      const startMinutes = Math.max(minGrid, Math.min(maxGrid - 15, rawStart));
      const endMinutes = Math.max(startMinutes + 15, Math.min(maxGrid, rawEnd));
      return { item, startMinutes, endMinutes };
    })
    .sort((a, b) => a.startMinutes - b.startMinutes || a.endMinutes - b.endMinutes);

  if (normalized.length === 0) return [];

  // Partition into overlapping clusters so non-overlapping groups use full width.
  const clusters: Array<typeof normalized> = [];
  let currentCluster: typeof normalized = [];
  let clusterEnd = -1;

  for (const entry of normalized) {
    if (currentCluster.length === 0 || entry.startMinutes < clusterEnd) {
      currentCluster.push(entry);
      clusterEnd = Math.max(clusterEnd, entry.endMinutes);
    } else {
      clusters.push(currentCluster);
      currentCluster = [entry];
      clusterEnd = entry.endMinutes;
    }
  }
  if (currentCluster.length > 0) clusters.push(currentCluster);

  const positioned: Array<PositionedCalendarItem<T>> = [];

  for (const cluster of clusters) {
    const colEndTimes: number[] = [];
    const assigned: Array<{ entry: (typeof normalized)[number]; col: number }> = [];

    for (const entry of cluster) {
      let col = colEndTimes.findIndex((end) => end <= entry.startMinutes);
      if (col === -1) {
        col = colEndTimes.length;
        colEndTimes.push(entry.endMinutes);
      } else {
        colEndTimes[col] = entry.endMinutes;
      }
      assigned.push({ entry, col });
    }

    const totalColumns = colEndTimes.length;
    for (const { entry, col } of assigned) {
      const topPx = ((entry.startMinutes - minGrid) / 60) * HOUR_HEIGHT_PX;
      const heightPx = Math.max(
        ((entry.endMinutes - entry.startMinutes) / 60) * HOUR_HEIGHT_PX,
        22
      );
      positioned.push({
        item: entry.item,
        startMinutes: entry.startMinutes,
        endMinutes: entry.endMinutes,
        topPx,
        heightPx,
        column: col,
        totalColumns,
      });
    }
  }

  return positioned;
}
