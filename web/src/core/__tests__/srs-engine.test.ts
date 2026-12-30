import { describe, expect, it } from "vitest";
import {
  calculateStreak,
  createInitialSrsCard,
  getGoldenTimeSummary,
  getMemoryDistribution,
  getMemoryLevel,
  isCardDue,
  previewIntervals,
  scheduleNextReview,
  sortDueQueue,
} from "../srs-engine";

describe("srs-engine", () => {
  it("creates a new card due immediately and advances schedule on Good", () => {
    const now = new Date("2026-12-30T10:00:00.000Z");
    const card = createInitialSrsCard("vocab-b5-01", "vocab", 5, now);
    expect(card.state).toBe("New");
    expect(isCardDue(card, now)).toBe(true);

    const afterGood = scheduleNextReview(card, 3, now);
    expect(afterGood.reps).toBe(1);
    expect(afterGood.mistakeCount).toBe(0);
    expect(new Date(afterGood.due).getTime()).toBeGreaterThan(now.getTime());
  });

  it("increments mistakeCount on Again and prioritizes ghost cards in due queue", () => {
    const now = new Date("2026-12-30T10:00:00.000Z");
    const a = createInitialSrsCard("vocab-b5-01", "vocab", 5, now);
    const b = createInitialSrsCard("vocab-b5-02", "vocab", 5, now);
    const failedB = scheduleNextReview(b, 1, now);
    expect(failedB.mistakeCount).toBe(1);

    const sorted = sortDueQueue([a, failedB]);
    expect(sorted[0].cardId).toBe("vocab-b5-02");
  });

  it("returns readable Vietnamese interval previews for ratings 1-4", () => {
    const now = new Date("2026-12-30T10:00:00.000Z");
    const card = createInitialSrsCard("kanji-001", "kanji", 1, now);
    const previews = previewIntervals(card, now);
    expect(previews[1]).toMatch(/^\d+[pgn]$/);
    expect(previews[4]).toMatch(/^\d+[pgn]$/);
  });

  it("computes consecutive study streak accurately", () => {
    const today = new Date("2026-12-30T12:00:00.000Z");
    expect(
      calculateStreak(["2026-12-28", "2026-12-29", "2026-12-30"], today)
    ).toBe(3);
    expect(calculateStreak(["2026-12-28", "2026-12-29"], today)).toBe(2);
    expect(calculateStreak(["2026-12-25"], today)).toBe(0);
  });

  it("classifies 5 memory levels and summarizes golden time windows", () => {
    const now = new Date("2026-12-30T10:00:00.000Z");
    const c1 = createInitialSrsCard("v1", "vocab", 1, now); // New -> level 1, due now
    const c2 = {
      ...createInitialSrsCard("v2", "vocab", 1, now),
      state: "Review" as const,
      stability: 2.2,
      due: new Date(now.getTime() + 30 * 60000).toISOString(), // +30m
    };
    const c3 = {
      ...createInitialSrsCard("v3", "vocab", 1, now),
      state: "Review" as const,
      stability: 7.5,
      due: new Date(now.getTime() + 3 * 3600000).toISOString(), // +3h
    };
    const c4 = {
      ...createInitialSrsCard("v4", "vocab", 1, now),
      state: "Review" as const,
      stability: 18,
      due: new Date(now.getTime() + 48 * 3600000).toISOString(),
    };
    const c5 = {
      ...createInitialSrsCard("v5", "vocab", 1, now),
      state: "Review" as const,
      stability: 45,
      due: new Date(now.getTime() + 10 * 86400000).toISOString(),
    };

    expect(getMemoryLevel(c1)).toBe(1);
    expect(getMemoryLevel(c2)).toBe(2);
    expect(getMemoryLevel(c3)).toBe(3);
    expect(getMemoryLevel(c4)).toBe(4);
    expect(getMemoryLevel(c5)).toBe(5);

    const dist = getMemoryDistribution([c1, c2, c3, c4, c5]);
    expect(dist).toEqual({ 1: 1, 2: 1, 3: 1, 4: 1, 5: 1 });

    const golden = getGoldenTimeSummary([c1, c2, c3, c4, c5], now);
    expect(golden.dueNow).toBe(1);
    expect(golden.dueWithin1h).toBe(2);
    expect(golden.dueToday).toBe(3);
    expect(golden.nextDueAt).toBe(c2.due);
  });
});
