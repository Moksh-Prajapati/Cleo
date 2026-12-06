import { describe, expect, it } from "vitest";
import {
  calculateProjectProgress,
  groupInboxTasks,
  isTaskInNext7Days,
  isTaskInTodayMain,
  isTaskOverdue,
} from "./cleo-logic";
import {
  HOUR_HEIGHT_PX,
  computeSnappedDropMinutes,
  layoutDayItems,
} from "./calendar-layout";
import type { TaskDTO } from "@/types/cleo";

function makeTask(overrides: Partial<TaskDTO> = {}): TaskDTO {
  return {
    id: overrides.id ?? "t1",
    projectId: null,
    title: "Test task",
    description: "",
    status: "todo",
    priority: "none",
    startAt: null,
    dueAt: null,
    scheduledStart: null,
    scheduledEnd: null,
    completedAt: null,
    createdAt: "2026-12-06T09:00:00.000Z",
    updatedAt: "2026-12-06T09:00:00.000Z",
    tags: [],
    ...overrides,
  };
}

describe("cleo-logic", () => {
  const now = new Date("2026-12-06T12:00:00");

  it("detects overdue tasks accurately while ignoring done/canceled", () => {
    expect(isTaskOverdue(makeTask({ dueAt: "2026-12-05" }), now)).toBe(true);
    expect(isTaskOverdue(makeTask({ dueAt: "2026-12-06T10:00" }), now)).toBe(true);
    expect(isTaskOverdue(makeTask({ dueAt: "2026-12-06T18:00" }), now)).toBe(false);
    expect(isTaskOverdue(makeTask({ dueAt: "2026-12-05", status: "done" }), now)).toBe(false);
    expect(isTaskOverdue(makeTask({ dueAt: "2026-12-05", status: "canceled" }), now)).toBe(false);
  });

  it("places unscheduled and today-timed non-overdue tasks into Today main tab", () => {
    expect(isTaskInTodayMain(makeTask(), now)).toBe(true);
    expect(isTaskInTodayMain(makeTask({ dueAt: "2026-12-06T15:00" }), now)).toBe(true);
    expect(isTaskInTodayMain(makeTask({ dueAt: "2026-12-06T09:00" }), now)).toBe(false);
    expect(isTaskInTodayMain(makeTask({ dueAt: "2026-12-08T15:00" }), now)).toBe(false);
  });

  it("filters Next 7 Days tasks inclusively across 7-day window", () => {
    expect(isTaskInNext7Days(makeTask({ dueAt: "2026-12-06T18:00" }), now)).toBe(true);
    expect(isTaskInNext7Days(makeTask({ dueAt: "2026-12-12T10:00" }), now)).toBe(true);
    expect(isTaskInNext7Days(makeTask({ dueAt: "2026-12-13T10:00" }), now)).toBe(false);
    expect(isTaskInNext7Days(makeTask(), now)).toBe(false);
  });

  it("groups Inbox tasks into scheduled-by-day and unscheduled", () => {
    const grouped = groupInboxTasks([
      makeTask({ id: "u1" }),
      makeTask({ id: "d2", dueAt: "2026-12-08T10:00" }),
      makeTask({ id: "d1", scheduledStart: "2026-12-06T14:00" }),
      makeTask({ id: "d1b", dueAt: "2026-12-06T16:00" }),
    ]);
    expect(grouped.unscheduled.map((t) => t.id)).toEqual(["u1"]);
    expect(grouped.scheduledByDay.map((g) => g.dayKey)).toEqual([
      "2026-12-06",
      "2026-12-08",
    ]);
    expect(grouped.scheduledByDay[0].tasks.map((t) => t.id)).toEqual(["d1", "d1b"]);
  });

  it("calculates project progress excluding canceled tasks", () => {
    expect(
      calculateProjectProgress([
        { status: "done" },
        { status: "in_progress" },
        { status: "todo" },
        { status: "canceled" },
      ])
    ).toEqual({ totalTasks: 3, completedTasks: 1, progress: 33 });
  });

  it("positions 10:30-13:45 calendar blocks proportionally and packs overlaps", () => {
    const laid = layoutDayItems([
      { id: "a", startAt: "2026-12-06T10:30", endAt: "2026-12-06T13:45" },
      { id: "b", startAt: "2026-12-06T11:00", endAt: "2026-12-06T12:00" },
    ]);
    expect(laid[0].topPx).toBe(4.5 * HOUR_HEIGHT_PX);
    expect(laid[0].heightPx).toBe(3.25 * HOUR_HEIGHT_PX);
    expect(laid[0].totalColumns).toBe(2);
    expect(laid[1].column).toBe(1);
  });

  it("aligns dropped block to translucent preview top edge using grabOffsetY", () => {
    // Column starts at y=100; 10:30 is 4.5 hours from 06:00 = 288px below column top.
    // If cursor is at 100 + 288 + 48 (grabbed 48px down inside the block),
    // top edge corresponds to 10:30 (630 mins), not cursor's 11:15.
    const snapped = computeSnappedDropMinutes(100 + 288 + 48, 100, 48, 60);
    expect(snapped).toBe(10 * 60 + 30);
  });
});
